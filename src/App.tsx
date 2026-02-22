import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, Minus, Square, Settings, Image as ImageIcon, Palette, Type, Play, Sun, Contrast } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { InteractiveBackground } from './components/InteractiveBackground';

const ModelViewer = 'model-viewer' as any;

type ASCIIMode = 'dots' | 'numbers' | 'standard' | 'cross' | 'custom';
type ColorMode = 'original' | 'custom';

const CHAR_MAPS = {
  standard: '@#S%?!*+;:- '.split(''),
  numbers: '0123456789 '.split(''),
  dots: '●•· '.split(''),
  cross: '×X+ '.split(''),
};

export default function App() {
  const [appState, setAppState] = useState<'loading' | 'intro' | 'main'>('loading');
  const [image, setImage] = useState<string | null>(null);
  const [density, setDensity] = useState(100);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(1);
  const [mode, setMode] = useState<ASCIIMode>('standard');
  const [customChars, setCustomChars] = useState('@#S%');
  const [colorMode, setColorMode] = useState<ColorMode>('custom');
  const [fgColor, setFgColor] = useState('#00FF00');
  const [bgColor, setBgColor] = useState('#000000');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modelViewerRef = useRef<any>(null);

  useEffect(() => {
    // Initial black to intro transition
    const timer = setTimeout(() => {
      setAppState('intro');
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const mouseDownPos = useRef({ x: 0, y: 0 });

  const handleInteractionStart = (e: React.MouseEvent | React.TouchEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    mouseDownPos.current = { x: clientX, y: clientY };

    if (modelViewerRef.current) {
      modelViewerRef.current.classList.add('interacting');
    }
  };

  const handleInteractionEnd = (e: React.MouseEvent | React.TouchEvent) => {
    if (modelViewerRef.current) {
      modelViewerRef.current.classList.remove('interacting');
      
      const clientX = 'changedTouches' in e ? e.changedTouches[0].clientX : e.clientX;
      const clientY = 'changedTouches' in e ? e.changedTouches[0].clientY : e.clientY;
      
      const dx = clientX - mouseDownPos.current.x;
      const dy = clientY - mouseDownPos.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // If it was a short click (not a drag), transition to main
      if (dist < 10) {
        setAppState('main');
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = () => {
    if (!image || !canvasRef.current) return;
    setIsProcessing(true);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = image;
    img.onload = () => {
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const aspectRatio = img.height / img.width;
      const width = density;
      const height = Math.floor(density * aspectRatio * 0.55);

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height);
      const pixels = imageData.data;
      
      let ascii = '';
      const chars = mode === 'custom' ? customChars.split('') : CHAR_MAPS[mode as keyof typeof CHAR_MAPS];

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          let r = pixels[i];
          let g = pixels[i + 1];
          let b = pixels[i + 2];
          const a = pixels[i + 3];

          if (a < 128) {
            ascii += ' ';
            continue;
          }

          // Apply Brightness
          r = Math.min(255, Math.max(0, r + brightness));
          g = Math.min(255, Math.max(0, g + brightness));
          b = Math.min(255, Math.max(0, b + brightness));

          // Apply Contrast
          r = Math.min(255, Math.max(0, (r - 128) * contrast + 128));
          g = Math.min(255, Math.max(0, (g - 128) * contrast + 128));
          b = Math.min(255, Math.max(0, (b - 128) * contrast + 128));

          let avgBrightness = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          
          const charIndex = Math.floor((1 - avgBrightness) * (chars.length - 1));
          const char = chars[charIndex];

          if (colorMode === 'original') {
            ascii += `<span style="color: rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})">${char}</span>`;
          } else {
            ascii += char;
          }
        }
        ascii += '\n';
      }

      if (outputRef.current) {
        outputRef.current.innerHTML = ascii;
        outputRef.current.style.color = colorMode === 'custom' ? fgColor : 'inherit';
        outputRef.current.style.backgroundColor = bgColor;
      }
      setIsProcessing(false);
    };
  };

  useEffect(() => {
    if (image && appState === 'main') {
      processImage();
    }
  }, [image, density, brightness, contrast, mode, colorMode, fgColor, bgColor, appState]);

  const downloadAs = (format: 'png' | 'jpg' | 'svg') => {
    if (!outputRef.current) return;

    if (format === 'svg') {
      const content = outputRef.current.innerText;
      const lines = content.split('\n');
      const fontSize = 12;
      const lineHeight = fontSize;
      const width = lines[0].length * fontSize * 0.6;
      const height = lines.length * lineHeight;

      let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
      svgContent += `<rect width="100%" height="100%" fill="${bgColor}" />`;
      
      lines.forEach((line, i) => {
        const color = colorMode === 'custom' ? fgColor : '#000000';
        svgContent += `<text x="0" y="${(i + 1) * lineHeight}" font-family="monospace" font-size="${fontSize}" fill="${color}">${line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`;
      });
      svgContent += `</svg>`;

      const blob = new Blob([svgContent], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ascii-art.svg`;
      link.click();
      return;
    }

    const content = outputRef.current.innerText;
    const lines = content.split('\n');
    const fontSize = 12;
    const lineHeight = fontSize;
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    tempCtx.font = `${fontSize}px monospace`;
    const charWidth = tempCtx.measureText('M').width;
    tempCanvas.width = lines[0].length * charWidth;
    tempCanvas.height = lines.length * lineHeight;

    tempCtx.fillStyle = bgColor;
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tempCtx.font = `${fontSize}px monospace`;
    tempCtx.textBaseline = 'top';

    if (colorMode === 'original') {
      const sourceCanvas = canvasRef.current!;
      const sourceCtx = sourceCanvas.getContext('2d')!;
      const sourceData = sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height).data;
      const chars = mode === 'custom' ? customChars.split('') : CHAR_MAPS[mode as keyof typeof CHAR_MAPS];

      for (let y = 0; y < sourceCanvas.height; y++) {
        for (let x = 0; x < sourceCanvas.width; x++) {
          const i = (y * sourceCanvas.width + x) * 4;
          let r = sourceData[i];
          let g = sourceData[i + 1];
          let b = sourceData[i + 2];
          const a = sourceData[i + 3];

          if (a < 128) continue;

          // Apply Brightness/Contrast to export too
          r = Math.min(255, Math.max(0, r + brightness));
          g = Math.min(255, Math.max(0, g + brightness));
          b = Math.min(255, Math.max(0, b + brightness));
          r = Math.min(255, Math.max(0, (r - 128) * contrast + 128));
          g = Math.min(255, Math.max(0, (g - 128) * contrast + 128));
          b = Math.min(255, Math.max(0, (b - 128) * contrast + 128));

          let avgBrightness = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          
          const charIndex = Math.floor((1 - avgBrightness) * (chars.length - 1));
          const char = chars[charIndex];

          tempCtx.fillStyle = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
          tempCtx.fillText(char, x * charWidth, y * lineHeight);
        }
      }
    } else {
      tempCtx.fillStyle = fgColor;
      lines.forEach((line, i) => {
        tempCtx.fillText(line, 0, i * lineHeight);
      });
    }

    const link = document.createElement('a');
    link.download = `ascii-art.${format}`;
    link.href = tempCanvas.toDataURL(`image/${format === 'jpg' ? 'jpeg' : 'png'}`);
    link.click();
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-black font-tahoma">
      <AnimatePresence mode="wait">
        {/* Initial Loading Screen */}
        {appState === 'loading' && (
          <motion.div 
            key="loading"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            className="absolute inset-0 bg-black z-50"
          />
        )}

        {/* Intro Scene */}
        {appState === 'intro' && (
          <motion.div 
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2 }}
            className="absolute inset-0 z-40 flex flex-col items-center justify-center"
          >
            {/* model-viewer as 3D Background/Logo */}
            <div className="absolute inset-0 -z-10">
              <ModelViewer
                ref={modelViewerRef}
                src="/assets/models/logo.glb"
                skybox-image="/assets/images/background.png"
                environment-image="/assets/images/background.png"
                auto-rotate
                auto-rotate-speed="2deg"
                auto-rotate-delay="0"
                interpolation-decay="50"
                camera-controls
                disable-zoom
                disable-pan
                min-phi="75deg"
                max-phi="75deg"
                interaction-prompt="none"
                camera-orbit="0deg 75deg 105%"
                onMouseDown={handleInteractionStart}
                onMouseUp={handleInteractionEnd}
                onTouchStart={handleInteractionStart}
                onTouchEnd={handleInteractionEnd}
                style={{ width: '100%', height: '100%', backgroundColor: '#000' }}
                alt="3D Logo Intro"
              >
                {/* Fallback if model doesn't load */}
                <div slot="poster" className="flex items-center justify-center h-full text-white/20 text-9xl font-bold italic">
                  
                </div>
              </ModelViewer>
            </div>

            {/* Click to Enter Hint */}
            {/* Click to Enter Hint */}
            <div className="absolute top-[75%] left-1/2 -translate-x-1/2 text-center space-y-6 z-50 pointer-events-none">

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 1 }}
              >
                <h1 className="text-white text-3xl font-ascii tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] mb-2">
                  ASCII ENGINE
                </h1>

                <p className="text-white/60 text-sm font-terminal tracking-[0.4em] animate-pulse">
                  CLICK ANYWHERE TO ENTER
                </p>

              </motion.div>

            </div>
          </motion.div>
        )}

        {/* Main Application */}
        {appState === 'main' && (
          <motion.div 
            key="main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
            className="min-h-screen p-4 md:p-8 flex items-center justify-center bg-[#000000] relative overflow-hidden"
          >
            {/* Interactive Background */}
            <InteractiveBackground />
            
            <div className="xp-window w-full max-w-6xl shadow-2xl z-10">
              {/* Title Bar */}
              <div className="xp-title-bar mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 overflow-hidden">
                    <ModelViewer
                      src="/assets/models/logo.glb"
                      auto-rotate
                      interaction-prompt="none"
                      style={{ width: '100%', height: '100%' }}
                    />
                  </div>
                  <span>ASCII Art Generator</span>
                </div>
                <div className="flex gap-1">
                  <button className="xp-button p-0.5 w-6 h-5 flex items-center justify-center bg-[#C0C0C0] text-black">
                    <Minus size={12} strokeWidth={3} />
                  </button>
                  <button className="xp-button p-0.5 w-6 h-5 flex items-center justify-center bg-[#C0C0C0] text-black">
                    <Square size={10} strokeWidth={3} />
                  </button>
                  <button 
                    onClick={() => setAppState('intro')}
                    className="xp-button p-0.5 w-6 h-5 flex items-center justify-center bg-[#C0C0C0] text-black hover:bg-red-500 hover:text-white"
                  >
                    <X size={12} strokeWidth={3} />
                  </button>
                </div>
              </div>

              {/* Menu Bar */}
              <div className="flex gap-4 px-2 py-1 text-xs border-b border-[#808080] mb-2">
                <button className="hover:bg-blue-800 hover:text-white px-2">File</button>
                <button className="hover:bg-blue-800 hover:text-white px-2">Edit</button>
                <button className="hover:bg-blue-800 hover:text-white px-2">View</button>
                <button className="hover:bg-blue-800 hover:text-white px-2">Help</button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 p-2">
                {/* Controls Panel */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="xp-window p-3 space-y-4 h-full overflow-y-auto max-h-[70vh]">
                    <div className="flex items-center gap-2 font-bold text-sm border-b border-[#808080] pb-1 mb-2">
                      <Settings size={14} />
                      <span>Configuration</span>
                    </div>

                    {/* Upload */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold">Local Image:</label>
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="xp-button w-full"
                      >
                        <Upload size={14} />
                        <span>Upload Image</span>
                      </button>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleFileUpload}
                      />
                    </div>

                    {/* Mode */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold flex items-center gap-1">
                        <Type size={14} />
                        <span>ASCII Mode:</span>
                      </label>
                      <select 
                        value={mode}
                        onChange={(e) => setMode(e.target.value as ASCIIMode)}
                        className="w-full bg-white xp-inset p-1 text-xs outline-none"
                      >
                        <option value="standard">Standard (@#S%)</option>
                        <option value="numbers">Numbers (0-9)</option>
                        <option value="dots">Dots (●•·)</option>
                        <option value="cross">Cross (×X+)</option>
                        <option value="custom">Custom Text</option>
                      </select>
                    </div>

                    {/* Custom Chars */}
                    {mode === 'custom' && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold">Custom Chars:</label>
                        <input 
                          type="text"
                          value={customChars}
                          onChange={(e) => setCustomChars(e.target.value)}
                          className="w-full bg-white xp-inset p-1 text-xs outline-none"
                          placeholder="e.g. ABC"
                        />
                      </div>
                    )}

                    {/* Density */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold">Density: {density}</label>
                      <input 
                        type="range" 
                        min="20" 
                        max="300" 
                        value={density}
                        onChange={(e) => setDensity(parseInt(e.target.value))}
                        className="w-full h-4 accent-blue-600"
                      />
                    </div>

                    {/* Brightness */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold flex items-center gap-1">
                        <Sun size={14} />
                        <span>Brightness: {brightness}</span>
                      </label>
                      <input 
                        type="range" 
                        min="-100" 
                        max="100" 
                        value={brightness}
                        onChange={(e) => setBrightness(parseInt(e.target.value))}
                        className="w-full h-4 accent-blue-600"
                      />
                    </div>

                    {/* Contrast */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold flex items-center gap-1">
                        <Contrast size={14} />
                        <span>Contrast: {contrast.toFixed(1)}</span>
                      </label>
                      <input 
                        type="range" 
                        min="0.1" 
                        max="3" 
                        step="0.1"
                        value={contrast}
                        onChange={(e) => setContrast(parseFloat(e.target.value))}
                        className="w-full h-4 accent-blue-600"
                      />
                    </div>

                    {/* Color Mode */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold flex items-center gap-1">
                        <Palette size={14} />
                        <span>Color Mode:</span>
                      </label>
                      <div className="flex flex-col gap-1">
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input 
                            type="radio" 
                            checked={colorMode === 'original'} 
                            onChange={() => setColorMode('original')}
                          />
                          <span>Original Colors</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input 
                            type="radio" 
                            checked={colorMode === 'custom'} 
                            onChange={() => setColorMode('custom')}
                          />
                          <span>Custom Colors</span>
                        </label>
                      </div>
                    </div>

                    {/* Custom Colors */}
                    {colorMode === 'custom' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold">Char Color:</label>
                          <input 
                            type="color" 
                            value={fgColor}
                            onChange={(e) => setFgColor(e.target.value)}
                            className="w-full h-8 cursor-pointer xp-inset p-0.5"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold">BG Color:</label>
                          <input 
                            type="color" 
                            value={bgColor}
                            onChange={(e) => setBgColor(e.target.value)}
                            className="w-full h-8 cursor-pointer xp-inset p-0.5"
                          />
                        </div>
                      </div>
                    )}

                    {/* Export */}
                    <div className="space-y-2 pt-4 border-t border-[#808080]">
                      <label className="text-xs font-bold">Export Results:</label>
                      <div className="grid grid-cols-3 gap-1">
                        <button onClick={() => downloadAs('png')} className="xp-button text-[10px] px-1">PNG</button>
                        <button onClick={() => downloadAs('jpg')} className="xp-button text-[10px] px-1">JPG</button>
                        <button onClick={() => downloadAs('svg')} className="xp-button text-[10px] px-1">SVG</button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Preview Panel */}
                <div className="lg:col-span-3">
                  <div className="xp-window p-1 h-full flex flex-col">
                    <div className="bg-white xp-inset flex-grow relative overflow-auto min-h-[500px] lg:min-h-0">
                      {!image ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-[#808080] gap-4">
                          <ImageIcon size={64} opacity={0.2} />
                          <p className="text-sm italic">Upload an image to generate ASCII art...</p>
                        </div>
                      ) : (
                        <div 
                          ref={outputRef}
                          className="font-mono text-[8px] leading-[8px] whitespace-pre p-4 min-w-max"
                          style={{ backgroundColor: bgColor }}
                        />
                      )}
                      {isProcessing && (
                        <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
                          <div className="xp-window p-4 flex items-center gap-4">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                            <span className="text-sm font-bold">Processing Pixels...</span>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Status Bar */}
                    <div className="flex justify-between items-center px-2 py-1 text-[10px] mt-1 border-t border-[#808080]">
                      <div className="flex gap-4">
                        <span className="xp-inset px-2 min-w-[120px]">Status: {image ? 'Processing' : 'Waiting'}</span>
                        <span className="xp-inset px-2 min-w-[120px]">Resolution: {density} chars</span>
                      </div>
                      <div className="xp-inset px-2">ASCII Engine Classic v1.0.2024</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Hidden processing canvas */}
            <canvas ref={canvasRef} className="hidden" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
