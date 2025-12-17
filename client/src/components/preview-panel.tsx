import { useRef, useCallback, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Minimize2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuizStore } from '@/lib/store';
import { TEMPLATES } from '@/lib/templates';
import { ASPECT_RATIOS, type AspectRatio } from '@/lib/types';
import { PreviewCanvas } from './preview-canvas';
import { cn } from '@/lib/utils';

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
  const { setIsGenerating, aspectRatio, selectedTemplate } = useQuizStore();

  const exportImage = useCallback(async () => {
    if (!previewRef.current) return;

    setIsGenerating(true);

    try {
      const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio) || ASPECT_RATIOS[0];
      
      const clonedElement = previewRef.current.cloneNode(true) as HTMLElement;
      clonedElement.style.transform = 'none';
      clonedElement.style.width = `${ratio.width}px`;
      clonedElement.style.height = `${ratio.height}px`;
      clonedElement.style.position = 'absolute';
      clonedElement.style.left = '-9999px';
      clonedElement.style.top = '-9999px';
      document.body.appendChild(clonedElement);

      const canvas = await html2canvas(clonedElement, {
        scale: 2,
        backgroundColor: null,
        useCORS: true,
        allowTaint: true,
        width: ratio.width,
        height: ratio.height,
        logging: false,
      });

      document.body.removeChild(clonedElement);

      canvas.toBlob((blob) => {
        if (blob) {
          const timestamp = new Date().toISOString().slice(0, 10);
          saveAs(blob, `code-quiz-${selectedTemplate}-${timestamp}.png`);
        }
      }, 'image/png');
    } catch (error) {
      console.error('Error generating image:', error);
    } finally {
      setIsGenerating(false);
    }
  }, [previewRef, aspectRatio, selectedTemplate, setIsGenerating]);

  return exportImage;
}

export function useExportVideo(previewRef: React.RefObject<HTMLDivElement>) {
  const { aspectRatio, selectedTemplate, options } = useQuizStore();
  const [isExportingVideo, setIsExportingVideo] = useState(false);

  const exportVideo = useCallback(async () => {
    if (!previewRef.current) return;

    setIsExportingVideo(true);

    try {
      const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio) || ASPECT_RATIOS[0];
      
      // Get background color before cloning
      const bgColor = getComputedStyle(previewRef.current).backgroundColor || '#1a1a2e';
      
      // Capture the full preview
      const clonedElement = previewRef.current.cloneNode(true) as HTMLElement;
      clonedElement.style.transform = 'none';
      clonedElement.style.width = `${ratio.width}px`;
      clonedElement.style.height = `${ratio.height}px`;
      clonedElement.style.position = 'absolute';
      clonedElement.style.left = '-9999px';
      clonedElement.style.top = '-9999px';
      document.body.appendChild(clonedElement);

      const sourceCanvas = await html2canvas(clonedElement, {
        scale: 2,
        backgroundColor: null,
        useCORS: true,
        allowTaint: true,
        width: ratio.width,
        height: ratio.height,
        logging: false,
      });

      document.body.removeChild(clonedElement);

      const videoCanvas = document.createElement('canvas');
      videoCanvas.width = sourceCanvas.width;
      videoCanvas.height = sourceCanvas.height;
      const ctx = videoCanvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      const stream = videoCanvas.captureStream(30);
      
      // Use WebM format (browser-supported)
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
      
      await new Promise<void>((resolve, reject) => {
        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        mediaRecorder.onstop = () => {
          try {
            const blob = new Blob(chunks, { type: 'video/webm' });
            const timestamp = new Date().toISOString().slice(0, 10);
            saveAs(blob, `code-quiz-${selectedTemplate}-${timestamp}.webm`);
            resolve();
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

    } catch (error) {
      console.error('Error generating video:', error);
    } finally {
      setIsExportingVideo(false);
    }
  }, [previewRef, aspectRatio, selectedTemplate, options]);

  return { exportVideo, isExportingVideo };
}
