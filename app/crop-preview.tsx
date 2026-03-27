import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  PanResponder,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImageManipulator from 'expo-image-manipulator';
import { searchIngredients } from '../lib/fuzzySearch';
import TextRecognition from '@react-native-ml-kit/text-recognition';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const DEFAULT_CROP_WIDTH = SCREEN_WIDTH * 0.8;
const DEFAULT_CROP_HEIGHT = DEFAULT_CROP_WIDTH * 1.2;
const MIN_CROP_SIZE = 80;
const TOP_SAFE = 100;    // below top bar
const BOTTOM_SAFE = 150; // above bottom bar

export default function CropPreviewScreen() {
  const params = useLocalSearchParams();
  const imageUri = params.imageUri as string;

  const paramWidth  = params.imageWidth  ? parseInt(params.imageWidth  as string) : 0;
  const paramHeight = params.imageHeight ? parseInt(params.imageHeight as string) : 0;

  const [isProcessing, setIsProcessing]   = useState(false);
  const [imageLoaded, setImageLoaded]     = useState(!!paramWidth && !!paramHeight);
  const [imageDimensions, setImageDimensions] = useState({
    width:  paramWidth,
    height: paramHeight,
  });

  const [showPreview, setShowPreview]   = useState(false);
  const [croppedUri, setCroppedUri]     = useState<string | null>(null);
  const [isRunningOCR, setIsRunningOCR] = useState(false);

  // ─── Crop box state — kept in a ref too so pan handlers always see fresh values ───
  const [cropArea, setCropArea] = useState({
    x:      (SCREEN_WIDTH  - DEFAULT_CROP_WIDTH)  / 2,
    y:      (SCREEN_HEIGHT - DEFAULT_CROP_HEIGHT) / 2 - 50,
    width:  DEFAULT_CROP_WIDTH,
    height: DEFAULT_CROP_HEIGHT,
  });
  // Ref mirror so PanResponder closures are never stale
  const cropAreaRef = useRef(cropArea);
  const updateCropArea = useCallback((next: typeof cropArea) => {
    cropAreaRef.current = next;
    setCropArea(next);
  }, []);

  // ─── Load dimensions for gallery images (camera already passes them) ────────────
  React.useEffect(() => {
    if (paramWidth && paramHeight) return; // already have them

    (async () => {
      try {
        // Use Image.getSize — no re-encoding needed
        await new Promise<void>((resolve, reject) => {
          Image.getSize(
            imageUri,
            (w, h) => {
              setImageDimensions({ width: w, height: h });
              setImageLoaded(true);
              resolve();
            },
            reject,
          );
        });
      } catch (err) {
        console.error('Failed to get image size:', err);
        // Fallback: use manipulator (last resort)
        try {
          const info = await ImageManipulator.manipulateAsync(imageUri, [], {
            compress: 1,
            format: ImageManipulator.SaveFormat.JPEG,
          });
          setImageDimensions({ width: info.width, height: info.height });
          setImageLoaded(true);
        } catch (e) {
          alert('Failed to load image. Please try again.');
        }
      }
    })();
  }, [imageUri, paramWidth, paramHeight]);

  // ─── THE FIX: correct cover-mode math ───────────────────────────────────────────
  //
  // With resizeMode="cover" the image is scaled so it FILLS the screen with no
  // empty space. The scale factor is max(screenW/imgW, screenH/imgH).
  // One dimension fills exactly; the other overflows and is centred (clipped).
  //
  const calculateImageCropCoordinates = () => {
    const { width: imgW, height: imgH } = imageDimensions;
    if (!imgW || !imgH) return null;

    const scaleToFill = Math.max(SCREEN_WIDTH / imgW, SCREEN_HEIGHT / imgH);

    // How large the image appears on screen after scaling
    const displayW = imgW * scaleToFill;
    const displayH = imgH * scaleToFill;

    // How much of the display overflows the screen on each axis (centred)
    const overflowX = (displayW - SCREEN_WIDTH)  / 2;
    const overflowY = (displayH - SCREEN_HEIGHT) / 2;

    // Crop box position in screen space → image pixel space
    // screen point = display point - overflow, so display point = screen point + overflow
    const imgScale = 1 / scaleToFill; // display px → image px

    const rawX = (cropAreaRef.current.x + overflowX) * imgScale;
    const rawY = (cropAreaRef.current.y + overflowY) * imgScale;
    const rawW = cropAreaRef.current.width  * imgScale;
    const rawH = cropAreaRef.current.height * imgScale;

    // Clamp so we never go out of image bounds
    const originX = Math.max(0, Math.min(Math.round(rawX), imgW - 1));
    const originY = Math.max(0, Math.min(Math.round(rawY), imgH - 1));
    const width   = Math.min(Math.round(rawW), imgW - originX);
    const height  = Math.min(Math.round(rawH), imgH - originY);

    console.log(`📐 Cover scale: ${scaleToFill.toFixed(3)}`);
    console.log(`📐 Display size: ${displayW.toFixed(0)}×${displayH.toFixed(0)}, overflow: ${overflowX.toFixed(0)},${overflowY.toFixed(0)}`);
    console.log(`✂️  Crop on image: x=${originX} y=${originY} w=${width} h=${height}`);

    return { originX, originY, width, height };
  };

  // ─── Pan responders — always read from cropAreaRef (never stale) ────────────────

  const gestureStart = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  const makeMoveResponder = () =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: () => {
        gestureStart.current = { ...cropAreaRef.current };
      },
      onPanResponderMove: (_, gs) => {
        const { x: sx, y: sy, width: sw, height: sh } = gestureStart.current;
        const newX = clamp(sx + gs.dx, 10, SCREEN_WIDTH  - sw - 10);
        const newY = clamp(sy + gs.dy, TOP_SAFE, SCREEN_HEIGHT - sh - BOTTOM_SAFE);
        updateCropArea({ x: newX, y: newY, width: sw, height: sh });
      },
    });

  const makeCornerResponder = (corner: 'tl' | 'tr' | 'bl' | 'br') =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: () => {
        gestureStart.current = { ...cropAreaRef.current };
      },
      onPanResponderMove: (_, gs) => {
        const { x: sx, y: sy, width: sw, height: sh } = gestureStart.current;
        let x = sx, y = sy, w = sw, h = sh;

        if (corner === 'tl') { x = sx + gs.dx; y = sy + gs.dy; w = sw - gs.dx; h = sh - gs.dy; }
        if (corner === 'tr') {                  y = sy + gs.dy; w = sw + gs.dx; h = sh - gs.dy; }
        if (corner === 'bl') { x = sx + gs.dx;                 w = sw - gs.dx; h = sh + gs.dy; }
        if (corner === 'br') {                                  w = sw + gs.dx; h = sh + gs.dy; }

        if (w < MIN_CROP_SIZE) { w = MIN_CROP_SIZE; if (corner === 'tl' || corner === 'bl') x = sx + sw - MIN_CROP_SIZE; }
        if (h < MIN_CROP_SIZE) { h = MIN_CROP_SIZE; if (corner === 'tl' || corner === 'tr') y = sy + sh - MIN_CROP_SIZE; }

        x = clamp(x, 10, SCREEN_WIDTH  - w - 10);
        y = clamp(y, TOP_SAFE, SCREEN_HEIGHT - h - BOTTOM_SAFE);
        w = clamp(w, MIN_CROP_SIZE, SCREEN_WIDTH  - x - 10);
        h = clamp(h, MIN_CROP_SIZE, SCREEN_HEIGHT - y - BOTTOM_SAFE);

        updateCropArea({ x, y, width: w, height: h });
      },
    });

  const makeEdgeResponder = (edge: 'top' | 'bottom' | 'left' | 'right') =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: () => {
        gestureStart.current = { ...cropAreaRef.current };
      },
      onPanResponderMove: (_, gs) => {
        const { x: sx, y: sy, width: sw, height: sh } = gestureStart.current;
        let x = sx, y = sy, w = sw, h = sh;

        if (edge === 'top')    { y = sy + gs.dy; h = sh - gs.dy; }
        if (edge === 'bottom') { h = sh + gs.dy; }
        if (edge === 'left')   { x = sx + gs.dx; w = sw - gs.dx; }
        if (edge === 'right')  { w = sw + gs.dx; }

        if (w < MIN_CROP_SIZE) { w = MIN_CROP_SIZE; if (edge === 'left')  x = sx + sw - MIN_CROP_SIZE; }
        if (h < MIN_CROP_SIZE) { h = MIN_CROP_SIZE; if (edge === 'top')   y = sy + sh - MIN_CROP_SIZE; }

        x = clamp(x, 10, SCREEN_WIDTH  - w - 10);
        y = clamp(y, TOP_SAFE, SCREEN_HEIGHT - h - BOTTOM_SAFE);
        w = clamp(w, MIN_CROP_SIZE, SCREEN_WIDTH  - x - 10);
        h = clamp(h, MIN_CROP_SIZE, SCREEN_HEIGHT - y - BOTTOM_SAFE);

        updateCropArea({ x, y, width: w, height: h });
      },
    });

  // Create all responders once
  const moveResponder   = useRef(makeMoveResponder()).current;
  const tlResponder     = useRef(makeCornerResponder('tl')).current;
  const trResponder     = useRef(makeCornerResponder('tr')).current;
  const blResponder     = useRef(makeCornerResponder('bl')).current;
  const brResponder     = useRef(makeCornerResponder('br')).current;
  const topResponder    = useRef(makeEdgeResponder('top')).current;
  const bottomResponder = useRef(makeEdgeResponder('bottom')).current;
  const leftResponder   = useRef(makeEdgeResponder('left')).current;
  const rightResponder  = useRef(makeEdgeResponder('right')).current;

  // ─── Crop & preview ──────────────────────────────────────────────────────────────

  const handleCropAndPreview = async () => {
    if (!imageLoaded) { alert('Image still loading…'); return; }
    setIsProcessing(true);
    try {
      const coords = calculateImageCropCoordinates();
      if (!coords) throw new Error('Could not calculate crop coordinates');

      const cropped = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ crop: coords }],
        { compress: 0.92, format: ImageManipulator.SaveFormat.JPEG },
      );
      setCroppedUri(cropped.uri);
      setShowPreview(true);
    } catch (err) {
      alert('Crop failed: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setIsProcessing(false);
    }
  };

  // ─── OCR ─────────────────────────────────────────────────────────────────────────

  const handleConfirmAndScan = async () => {
    if (!croppedUri) return;
    setIsRunningOCR(true);
    try {
      const result = await TextRecognition.recognize(croppedUri);
      const text = result.text;
      if (!text?.trim()) throw new Error('No text detected — try adjusting the crop area.');

      const { harmful, safe, allScanned } = searchIngredients(text);
      router.replace({
        pathname: '/results',
        params: {
          harmful:     JSON.stringify(harmful),
          safe:        JSON.stringify(safe),
          allScanned:  JSON.stringify(allScanned),
          scannedText: text,
        },
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to process image');
      setIsRunningOCR(false);
    }
  };

  const handleRetake = () => {
    setShowPreview(false);
    setCroppedUri(null);
    setIsRunningOCR(false);
  };

  // ─── Loading ─────────────────────────────────────────────────────────────────────

  if (!imageLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00d4ff" />
        <Text style={styles.loadingText}>Loading image…</Text>
      </View>
    );
  }

  // ─── Preview screen ───────────────────────────────────────────────────────────────

  if (showPreview && croppedUri) {
    return (
      <View style={styles.container}>
        <View style={styles.resultHeader}>
          <TouchableOpacity style={styles.backBtn} onPress={handleRetake}>
            <Text style={styles.backBtnText}>← Adjust</Text>
          </TouchableOpacity>
          <Text style={styles.resultTitle}>Preview</Text>
          <View style={{ width: 80 }} />
        </View>

        <ScrollView style={styles.resultScroll} contentContainerStyle={styles.resultContent}>
          <Text style={styles.resultSubtitle}>Does this look right?</Text>

          <Image
            source={{ uri: croppedUri }}
            style={styles.resultImage}
            resizeMode="contain"
          />

          {isRunningOCR ? (
            <View style={styles.ocrProcessing}>
              <ActivityIndicator size="large" color="#00d4ff" />
              <Text style={styles.ocrText}>Running OCR & Analysis…</Text>
            </View>
          ) : (
            <>
              <TouchableOpacity style={styles.confirmButton} onPress={handleConfirmAndScan}>
                <LinearGradient
                  colors={['#00d4ff', '#0099cc']}
                  style={styles.confirmGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.confirmButtonText}>✓ Yes, Scan This</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.retryButton} onPress={handleRetake}>
                <Text style={styles.retryButtonText}>← Adjust Crop Area</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  // ─── Crop screen ─────────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      {/* Full-screen image */}
      <Image source={{ uri: imageUri }} style={styles.backgroundImage} resizeMode="cover" />

      {/* Dark overlay with hole cut out for crop box */}
      <View style={styles.overlayContainer}>
        {/* Top strip */}
        <View style={[styles.darkOverlay, { height: cropArea.y }]} />
        {/* Middle row */}
        <View style={{ flexDirection: 'row', height: cropArea.height }}>
          <View style={[styles.darkOverlay, { width: cropArea.x }]} />
          <View style={{ width: cropArea.width }} />
          <View style={[styles.darkOverlay, { flex: 1 }]} />
        </View>
        {/* Bottom strip */}
        <View style={[styles.darkOverlay, { flex: 1 }]} />
      </View>

      {/* Crop box */}
      <View
        style={[styles.cropBox, {
          left:   cropArea.x,
          top:    cropArea.y,
          width:  cropArea.width,
          height: cropArea.height,
        }]}
      >
        {/* Grid lines */}
        <View style={[styles.gridLine, styles.gridV1]} />
        <View style={[styles.gridLine, styles.gridV2]} />
        <View style={[styles.gridLine, styles.gridH1]} />
        <View style={[styles.gridLine, styles.gridH2]} />

        {/* Move handle (centre) */}
        <View style={styles.moveArea} {...moveResponder.panHandlers} />

        {/* Corner handles */}
        {(['tl','tr','bl','br'] as const).map(c => (
          <View
            key={c}
            style={[styles.cornerHandle, styles[c]]}
            {...(c==='tl' ? tlResponder : c==='tr' ? trResponder : c==='bl' ? blResponder : brResponder).panHandlers}
          >
            <View style={styles.cornerDot} />
          </View>
        ))}

        {/* Edge handles */}
        <View style={[styles.edgeHandle, styles.edgeTop]}    {...topResponder.panHandlers} />
        <View style={[styles.edgeHandle, styles.edgeBottom]} {...bottomResponder.panHandlers} />
        <View style={[styles.edgeHandle, styles.edgeLeft]}   {...leftResponder.panHandlers} />
        <View style={[styles.edgeHandle, styles.edgeRight]}  {...rightResponder.panHandlers} />
      </View>

      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
          <Text style={styles.cancelButtonText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.titleText}>Adjust Crop Area</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Bottom bar */}
      <View style={styles.bottomBar}>
        {isProcessing ? (
          <View style={styles.processingContainer}>
            <ActivityIndicator size="large" color="#00d4ff" />
            <Text style={styles.processingText}>Cropping…</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.continueButton} onPress={handleCropAndPreview}>
            <LinearGradient
              colors={['#00d4ff', '#0099cc']}
              style={styles.continueGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.continueButtonText}>✓ Continue</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#000' },
  loadingContainer: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  loadingText:      { color: '#FFFFFF', fontSize: 16, marginTop: 16 },
  backgroundImage:  { ...StyleSheet.absoluteFillObject },
  overlayContainer: { ...StyleSheet.absoluteFillObject },
  darkOverlay:      { backgroundColor: 'rgba(0,0,0,0.65)' },

  cropBox: {
    position:    'absolute',
    borderWidth: 2,
    borderColor: '#00d4ff',
  },

  gridLine:  { position: 'absolute', backgroundColor: 'rgba(0,212,255,0.3)' },
  gridV1:    { left: '33.33%', width: 1, top: 0, bottom: 0 },
  gridV2:    { left: '66.66%', width: 1, top: 0, bottom: 0 },
  gridH1:    { top: '33.33%', height: 1, left: 0, right: 0 },
  gridH2:    { top: '66.66%', height: 1, left: 0, right: 0 },

  moveArea: { ...StyleSheet.absoluteFillObject, margin: 35 },

  cornerHandle: { position: 'absolute', width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  tl: { top: -22,  left:  -22 },
  tr: { top: -22,  right: -22 },
  bl: { bottom: -22, left:  -22 },
  br: { bottom: -22, right: -22 },
  cornerDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#00d4ff',
  },

  edgeHandle:  { position: 'absolute', backgroundColor: 'transparent' },
  edgeTop:     { top: -12,    left: 40, right: 40, height: 24 },
  edgeBottom:  { bottom: -12, left: 40, right: 40, height: 24 },
  edgeLeft:    { left: -12,   top: 40, bottom: 40, width: 24 },
  edgeRight:   { right: -12,  top: 40, bottom: 40, width: 24 },

  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 50, paddingHorizontal: 20, paddingBottom: 15,
  },
  cancelButton:     { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  cancelButtonText: { color: '#FFFFFF', fontSize: 28, fontWeight: '300' },
  titleText:        { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingBottom: 40, paddingHorizontal: 20,
  },
  processingContainer: { alignItems: 'center', paddingVertical: 20 },
  processingText:      { color: '#FFFFFF', fontSize: 16, marginTop: 12, fontWeight: '600' },
  continueButton:      { height: 60, borderRadius: 12, overflow: 'hidden' },
  continueGradient:    { flex: 1, justifyContent: 'center', alignItems: 'center' },
  continueButtonText:  { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },

  // Preview screen
  resultHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: '#1a1a2e',
  },
  backBtn:        { paddingVertical: 8, paddingHorizontal: 16 },
  backBtnText:    { color: '#00d4ff', fontSize: 18, fontWeight: '600' },
  resultTitle:    { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  resultScroll:   { flex: 1, backgroundColor: '#0f0f1e' },
  resultContent:  { padding: 20, alignItems: 'center' },
  resultSubtitle: { color: '#FFFFFF', fontSize: 16, marginBottom: 20, fontWeight: '600' },
  resultImage:    {
    width: SCREEN_WIDTH - 40, height: SCREEN_HEIGHT * 0.45,
    backgroundColor: '#000', borderRadius: 12, borderWidth: 2, borderColor: '#00d4ff',
  },
  ocrProcessing:  { width: '100%', paddingVertical: 40, alignItems: 'center' },
  ocrText:        { color: '#00d4ff', fontSize: 16, fontWeight: '600', marginTop: 16 },
  confirmButton:  { width: '100%', height: 60, borderRadius: 12, overflow: 'hidden', marginTop: 24, marginBottom: 16 },
  confirmGradient:{ flex: 1, justifyContent: 'center', alignItems: 'center' },
  confirmButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  retryButton:    {
    width: '100%', height: 56, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
  },
  retryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});