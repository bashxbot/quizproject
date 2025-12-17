import { useRef, useCallback, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Minimize2 } from 'lucide-react';
import { toPng, toCanvas } from 'html-to-image';
import { saveAs } from 'file-saver';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuizStore } from '@/lib/store';
import { TEMPLATES } from '@/lib/templates';
import { ASPECT_RATIOS, type AspectRatio } from '@/lib/types';
import { PreviewCanvas } from './preview-canvas';
import { cn } from '@/lib/utils';

// Cache for preloaded images as base64
const imageCache = new Map<string, string>();

// Helper to preload and convert external images to base64
async function preloadImageAsBase64(url: string): Promise<string> {
  if (imageCache.has(url)) {
    return imageCache.get(url)!;
  }
  
  try {
    const response = await fetch(url, { mode: 'cors' });
    const blob = await response.blob();
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
    imageCache.set(url, base64);
    return base64;
  } catch (error) {
    console.warn('Could not convert image to base64:', url);
    return url;
  }
}

// Wait for fonts to be loaded
async function waitForFonts(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch (e) {
    await new Promise(resolve => setTimeout(resolve, 200));
  }
}

// Convert all images in element to base64
async function inlineImages(element: HTMLElement): Promise<void> {
  const images = element.querySelectorAll('img');
  for (const img of Array.from(images)) {
    if (img.src.startsWith('http')) {
      const base64 = await preloadImageAsBase64(img.src);
      img.src = base64;
      await img.decode().catch(() => {});
    }
  }
}

const ZOOM_LEVELS = [25, 50, 75, 100, 125, 150];

interface PreviewPanelProps {
  previewRef: React.RefObject<HTMLDivElement>;
}

export function PreviewPanel({ previewRef }: PreviewPanelProps) {
  const {
    selectedTemplate,
    setSelectedTemplate,
    aspectRatio,
    setAspectRatio,
    zoomLevel,
    setZoomLevel,
  } = useQuizStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.3);

  const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio) || ASPECT_RATIOS[0];

  useEffect(() => {
    const calculateFitScale = () => {
      if (!containerRef.current) return;
      
      const containerWidth = containerRef.current.clientWidth - 32;
      const containerHeight = containerRef.current.clientHeight - 32;
      
      const scaleX = containerWidth / ratio.width;
      const scaleY = containerHeight / ratio.height;
      
      setFitScale(Math.min(scaleX, scaleY));
    };

    calculateFitScale();
    window.addEventListener('resize', calculateFitScale);
    return () => window.removeEventListener('resize', calculateFitScale);
  }, [ratio.width, ratio.height]);

  const actualScale = zoomLevel === -1 ? fitScale : (zoomLevel / 100);

  const handleZoomIn = () => {
    if (zoomLevel === -1) {
      setZoomLevel(ZOOM_LEVELS[ZOOM_LEVELS.indexOf(100) + 1] || 125);
    } else {
      const currentIndex = ZOOM_LEVELS.indexOf(zoomLevel);
      if (currentIndex < ZOOM_LEVELS.length - 1) {
        setZoomLevel(ZOOM_LEVELS[currentIndex + 1]);
      }
    }
  };

  const handleZoomOut = () => {
    if (zoomLevel === -1) {
      setZoomLevel(ZOOM_LEVELS[ZOOM_LEVELS.indexOf(100) - 1] || 75);
    } else {
      const currentIndex = ZOOM_LEVELS.indexOf(zoomLevel);
      if (currentIndex > 0) {
        setZoomLevel(ZOOM_LEVELS[currentIndex - 1]);
      }
    }
  };

  const handleFitToScreen = () => {
    setZoomLevel(-1);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 bg-card/30 p-3 backdrop-blur-sm lg:p-4">
        <div className="flex flex-wrap items-center gap-2 lg:gap-3">
          <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
            <SelectTrigger className="w-[160px] bg-background/50" data-testid="select-template-preview">
              <SelectValue placeholder="Template" />
            </SelectTrigger>
            <SelectContent>
              {TEMPLATES.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex rounded-lg border border-border/50 bg-background/30">
            {ASPECT_RATIOS.map((r) => (
              <button
                key={r.value}
                onClick={() => setAspectRatio(r.value)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium transition-all first:rounded-l-md last:rounded-r-md',
                  aspectRatio === r.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
                data-testid={`button-preview-ratio-${r.value.replace(':', '-')}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleZoomOut}
            disabled={zoomLevel === ZOOM_LEVELS[0]}
            className="h-8 w-8"
            data-testid="button-zoom-out"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="min-w-[50px] text-center text-xs text-muted-foreground" data-testid="text-zoom-level">
            {zoomLevel === -1 ? 'Fit' : `${zoomLevel}%`}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleZoomIn}
            disabled={zoomLevel === ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
            className="h-8 w-8"
            data-testid="button-zoom-in"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleFitToScreen}
            className={cn('h-8 w-8', zoomLevel === -1 && 'text-primary')}
            data-testid="button-zoom-fit"
            aria-label="Fit to screen"
          >
            {zoomLevel === -1 ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex flex-1 items-center justify-center overflow-auto bg-muted/30 p-4"
        style={{
          backgroundImage: `
            radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.1) 1px, transparent 0)
          `,
          backgroundSize: '16px 16px',
        }}
      >
        <motion.div
          className="rounded-lg shadow-2xl ring-1 ring-black/10"
          style={{
            width: ratio.width * actualScale,
            height: ratio.height * actualScale,
          }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          key={`${aspectRatio}-${selectedTemplate}`}
        >
          <PreviewCanvas ref={previewRef} scale={actualScale} />
        </motion.div>
      </div>
    </div>
  );
}

export function useExportImage(previewRef: React.RefObject<HTMLDivElement>) {
  const { setIsGenerating, aspectRatio, selectedTemplate, selectedLanguage } = useQuizStore();

  const exportImage = useCallback(async () => {
    if (!previewRef.current) return;

    setIsGenerating(true);
    let offscreenContainer: HTMLDivElement | null = null;

    try {
      const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio) || ASPECT_RATIOS[0];
      
      // Wait for fonts to be ready
      await waitForFonts();
      
      // Preload the language icon as base64 first
      const iconBase64 = await preloadImageAsBase64(selectedLanguage.icon);
      
      // Create an offscreen container at full size (no transform)
      offscreenContainer = document.createElement('div');
      offscreenContainer.style.cssText = `
        position: fixed;
        left: -99999px;
        top: 0;
        width: ${ratio.width}px;
        height: ${ratio.height}px;
        overflow: hidden;
        z-index: -9999;
      `;
      document.body.appendChild(offscreenContainer);
      
      // Clone the preview element
      const clone = previewRef.current.cloneNode(true) as HTMLElement;
      clone.style.transform = 'none';
      clone.style.width = `${ratio.width}px`;
      clone.style.height = `${ratio.height}px`;
      offscreenContainer.appendChild(clone);
      
      // Replace external images with base64 in the clone
      const logoImg = clone.querySelector('img') as HTMLImageElement | null;
      if (logoImg) {
        logoImg.src = iconBase64;
        await logoImg.decode().catch(() => {});
      }
      
      // Wait for layout to settle
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Use html-to-image for better rendering
      const dataUrl = await toPng(clone, {
        width: ratio.width,
        height: ratio.height,
        pixelRatio: 2,
        cacheBust: true,
      });
      
      // Convert data URL to blob and save
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const timestamp = new Date().toISOString().slice(0, 10);
      saveAs(blob, `code-quiz-${selectedTemplate}-${timestamp}.png`);
      
    } catch (error) {
      console.error('Error generating image:', error);
    } finally {
      // Clean up offscreen container
      if (offscreenContainer && offscreenContainer.parentNode) {
        offscreenContainer.parentNode.removeChild(offscreenContainer);
      }
      setIsGenerating(false);
    }
  }, [previewRef, aspectRatio, selectedTemplate, selectedLanguage, setIsGenerating]);

  return exportImage;
}

// FFmpeg instance singleton
let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoading = false;

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }
  
  if (ffmpegLoading) {
    // Wait for existing load to complete
    while (ffmpegLoading) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (ffmpegInstance && ffmpegInstance.loaded) {
      return ffmpegInstance;
    }
  }
  
  ffmpegLoading = true;
  
  try {
    const ffmpeg = new FFmpeg();
    
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  } finally {
    ffmpegLoading = false;
  }
}

export function useExportVideo(previewRef: React.RefObject<HTMLDivElement>) {
  const { aspectRatio, selectedTemplate, options, selectedLanguage } = useQuizStore();
  const [isExportingVideo, setIsExportingVideo] = useState(false);

  const exportVideo = useCallback(async () => {
    if (!previewRef.current) return;

    setIsExportingVideo(true);
    let offscreenContainer: HTMLDivElement | null = null;

    try {
      const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio) || ASPECT_RATIOS[0];
      
      // Wait for fonts to be ready
      await waitForFonts();
      
      // Preload the language icon as base64 first
      const iconBase64 = await preloadImageAsBase64(selectedLanguage.icon);
      
      // Get background color
      const bgColor = getComputedStyle(previewRef.current).backgroundColor || '#1a1a2e';
      
      // Create an offscreen container at full size (no transform)
      offscreenContainer = document.createElement('div');
      offscreenContainer.style.cssText = `
        position: fixed;
        left: -99999px;
        top: 0;
        width: ${ratio.width}px;
        height: ${ratio.height}px;
        overflow: hidden;
        z-index: -9999;
      `;
      document.body.appendChild(offscreenContainer);
      
      // Clone the preview element
      const clone = previewRef.current.cloneNode(true) as HTMLElement;
      clone.style.transform = 'none';
      clone.style.width = `${ratio.width}px`;
      clone.style.height = `${ratio.height}px`;
      offscreenContainer.appendChild(clone);
      
      // Replace external images with base64 in the clone
      const logoImg = clone.querySelector('img') as HTMLImageElement | null;
      if (logoImg) {
        logoImg.src = iconBase64;
        await logoImg.decode().catch(() => {});
      }
      
      // Wait for layout to settle
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Use html-to-image toCanvas for video
      const sourceCanvas = await toCanvas(clone, {
        width: ratio.width,
        height: ratio.height,
        pixelRatio: 2,
        cacheBust: true,
      });
      
      // Clean up offscreen container after capturing
      if (offscreenContainer && offscreenContainer.parentNode) {
        offscreenContainer.parentNode.removeChild(offscreenContainer);
        offscreenContainer = null;
      }

      const videoCanvas = document.createElement('canvas');
      videoCanvas.width = sourceCanvas.width;
      videoCanvas.height = sourceCanvas.height;
      const ctx = videoCanvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      const stream = videoCanvas.captureStream(30);
      
      // Use WebM format for recording (browser-supported)
      let mimeType = 'video/webm;codecs=vp9';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm;codecs=vp8';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm';
        }
      }

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000,
      });

      const chunks: Blob[] = [];
      const optionCount = options.length;
      
      // Record the animation as WebM first
      const webmBlob = await new Promise<Blob>((resolve, reject) => {
        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        mediaRecorder.onstop = () => {
          try {
            const blob = new Blob(chunks, { type: 'video/webm' });
            resolve(blob);
          } catch (err) {
            reject(err);
          }
        };

        mediaRecorder.onerror = () => {
          reject(new Error('MediaRecorder error'));
        };

        mediaRecorder.start(100);

        // Animation timing
        const TITLE_DURATION = 800;
        const CODE_DURATION = 1200;
        const OPTION_DURATION = 400;
        const HOLD_DURATION = 2000;
        
        const totalDuration = TITLE_DURATION + CODE_DURATION + (optionCount * OPTION_DURATION) + HOLD_DURATION;
        const startTime = performance.now();

        // Easing function
        const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

        // Layout percentages (approximate based on typical quiz layout)
        const width = videoCanvas.width;
        const height = videoCanvas.height;
        const titleEndY = height * 0.12;
        const codeEndY = height * 0.50;
        const optionsStartY = codeEndY;
        const optionHeight = (height - optionsStartY - height * 0.08) / optionCount;

        const animate = () => {
          const elapsed = performance.now() - startTime;
          
          // Clear and draw background
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, width, height);
          
          // Calculate progress for each section
          const titleProgress = Math.min(1, elapsed / TITLE_DURATION);
          const codeProgress = elapsed > TITLE_DURATION 
            ? Math.min(1, (elapsed - TITLE_DURATION) / CODE_DURATION) 
            : 0;
          const optionsStartTime = TITLE_DURATION + CODE_DURATION;
          
          // Draw full source image
          ctx.globalAlpha = 1;
          ctx.drawImage(sourceCanvas, 0, 0);
          
          // Cover unrevealed sections with background
          ctx.fillStyle = bgColor;
          
          // Hide title if not yet revealed (fade effect via partial cover)
          if (titleProgress < 1) {
            ctx.globalAlpha = 1 - easeOutCubic(titleProgress);
            ctx.fillRect(0, 0, width, titleEndY);
          }
          
          // Hide code section if not yet revealed
          if (codeProgress < 1) {
            ctx.globalAlpha = 1 - easeOutCubic(codeProgress);
            ctx.fillRect(0, titleEndY, width, codeEndY - titleEndY);
          }
          
          // Hide options that haven't been revealed yet
          for (let i = 0; i < optionCount; i++) {
            const optionStartTime = optionsStartTime + (i * OPTION_DURATION);
            const optionProgress = elapsed > optionStartTime 
              ? Math.min(1, (elapsed - optionStartTime) / OPTION_DURATION) 
              : 0;
            
            if (optionProgress < 1) {
              ctx.globalAlpha = 1 - easeOutCubic(optionProgress);
              const y = optionsStartY + (i * optionHeight);
              ctx.fillRect(0, y, width, optionHeight);
            }
          }
          
          // Hide remaining content (handle area) until all options shown
          const allOptionsEnd = optionsStartTime + (optionCount * OPTION_DURATION);
          if (elapsed < allOptionsEnd) {
            ctx.globalAlpha = 1;
            const handleY = optionsStartY + (optionCount * optionHeight);
            ctx.fillRect(0, handleY, width, height - handleY);
          }
          
          ctx.globalAlpha = 1;
          
          if (elapsed < totalDuration) {
            requestAnimationFrame(animate);
          } else {
            // Final frame - show complete image
            ctx.drawImage(sourceCanvas, 0, 0);
            setTimeout(() => {
              mediaRecorder.stop();
            }, 100);
          }
        };

        requestAnimationFrame(animate);
      });

      // Convert WebM to MP4 using FFmpeg
      const ffmpeg = await getFFmpeg();
      
      const webmData = await fetchFile(webmBlob);
      await ffmpeg.writeFile('input.webm', webmData);
      
      await ffmpeg.exec([
        '-i', 'input.webm',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '23',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        'output.mp4'
      ]);
      
      const mp4Data = await ffmpeg.readFile('output.mp4');
      const mp4Blob = new Blob([mp4Data], { type: 'video/mp4' });
      
      // Cleanup
      await ffmpeg.deleteFile('input.webm');
      await ffmpeg.deleteFile('output.mp4');
      
      const timestamp = new Date().toISOString().slice(0, 10);
      saveAs(mp4Blob, `code-quiz-${selectedTemplate}-${timestamp}.mp4`);

    } catch (error) {
      console.error('Error generating video:', error);
    } finally {
      // Clean up offscreen container if it still exists
      if (offscreenContainer && offscreenContainer.parentNode) {
        offscreenContainer.parentNode.removeChild(offscreenContainer);
      }
      setIsExportingVideo(false);
    }
  }, [previewRef, aspectRatio, selectedTemplate, options, selectedLanguage]);

  return { exportVideo, isExportingVideo };
}
