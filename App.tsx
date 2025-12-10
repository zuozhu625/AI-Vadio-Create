import React, { useState, useCallback } from 'react';
import { Demographic, StoryboardFrame, AppStep, CommercialConfig, Language, AspectRatio } from './types';
import { generateStoryboardScript, generateSceneImage, generateSceneVideo } from './services/geminiService';
import { SeamlessPlayer } from './components/SeamlessPlayer';
import { translations } from './locales';

const App: React.FC = () => {
  // Language state
  const [lang, setLang] = useState<Language>('en');
  
  // We use 'upload' as the initial idle state, but the UI is now unified
  const [step, setStep] = useState<AppStep>('upload');
  const [config, setConfig] = useState<CommercialConfig>({
    demographic: Demographic.YOUNG_FEMALE,
    aspectRatio: '16:9',
    productImage: '',
    productMimeType: ''
  });
  const [frames, setFrames] = useState<StoryboardFrame[]>([]);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const t = translations[lang];

  // File Upload Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setConfig(prev => ({
        ...prev,
        productImage: reader.result as string,
        productMimeType: file.type
      }));
      if (step === 'upload') setStep('config');
    };
    reader.readAsDataURL(file);
  };

  // Helper to download a specific video URL
  const downloadVideo = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Main Generation Orchestrator
  const startGeneration = async () => {
    if (!config.productImage) return;
    
    setStep('processing');
    setGlobalError(null);
    setFrames([]); // Clear previous result

    try {
      // 1. Generate Script (Language passed to ensure narrative is translated)
      console.log("Generating Script...");
      const script = await generateStoryboardScript(
        config.productImage, 
        config.productMimeType, 
        config.demographic, 
        lang
      );
      
      const initialFrames: StoryboardFrame[] = script.map((s, i) => ({
        id: i,
        description: s.narrative,
        visualPrompt: s.visualPrompt,
        status: 'pending'
      }));
      setFrames(initialFrames);

      // 2. Process each frame sequentially
      const updatedFrames = [...initialFrames];

      for (let i = 0; i < updatedFrames.length; i++) {
        updatedFrames[i].status = 'generating_image';
        setFrames([...updatedFrames]);

        try {
          // Generate Image (Nano Banana)
          const imageUrl = await generateSceneImage(
            config.productImage, 
            config.productMimeType, 
            updatedFrames[i].visualPrompt
          );
          updatedFrames[i].imageUrl = imageUrl;
          updatedFrames[i].status = 'image_ready';
          setFrames([...updatedFrames]);

          // Artificial delay before video generation to reduce rate limit hits (Cool down)
          await new Promise(r => setTimeout(r, 2000));

          // Generate Video (Veo 3.1 Fast)
          updatedFrames[i].status = 'generating_video';
          setFrames([...updatedFrames]);
          
          // Retry Loop for Video Generation
          // If the service-level retry (backoff) fails or other errors occur, 
          // we explicitly retry the generation action here a few more times.
          let videoUrl = '';
          let attempts = 0;
          const maxAttempts = 3;
          
          while(attempts < maxAttempts) {
             try {
                videoUrl = await generateSceneVideo(
                  imageUrl, 
                  updatedFrames[i].visualPrompt,
                  config.aspectRatio
                );
                break; // Success
             } catch (genError) {
                console.warn(`Video generation attempt ${attempts + 1} failed:`, genError);
                attempts++;
                if (attempts >= maxAttempts) throw genError; // Throw if all attempts fail
                // Wait before app-level retry
                await new Promise(r => setTimeout(r, 3000));
             }
          }

          updatedFrames[i].videoUrl = videoUrl;
          updatedFrames[i].status = 'video_ready';
          setFrames([...updatedFrames]);
          
          // Add a significant delay between scenes to ensure we don't spam the API
          if (i < updatedFrames.length - 1) {
             console.log("Cooling down API for 3 seconds...");
             await new Promise(r => setTimeout(r, 3000));
          }

        } catch (err) {
          console.error(`Error processing frame ${i}`, err);
          updatedFrames[i].status = 'error';
          setFrames([...updatedFrames]);
        }
      }

      setStep('result');

    } catch (e: any) {
      setGlobalError(e.message || "An unexpected error occurred.");
      setStep('config');
    }
  };

  const completedVideos = frames.filter(f => f.videoUrl).map(f => f.videoUrl!);
  const isGenerating = step === 'processing';
  const showResults = frames.length > 0;

  return (
    <div className="min-h-screen bg-neutral-900 text-white font-sans selection:bg-indigo-500 selection:text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-neutral-900/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-lg" />
            <span className="font-bold text-lg tracking-tight">AdGen<span className="text-indigo-400">.ai</span></span>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex bg-black/40 rounded-lg p-1 border border-white/10">
              {(['en', 'zh', 'vi', 'th'] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    lang === l ? 'bg-indigo-600 text-white shadow-md' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="hidden sm:block text-xs font-mono text-neutral-400">
               {t.poweredBy}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        
        {globalError && (
          <div className="mb-8 p-4 bg-red-500/10 border border-red-500/50 rounded-xl text-red-200">
            Error: {globalError}
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-12 items-start">
          
          {/* LEFT COLUMN: IMAGE INPUT & SCENE PREVIEWS */}
          <div className="space-y-8">
             <div>
                <h2 className="text-2xl font-bold mb-2 flex items-center gap-3">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-600 text-sm font-bold shadow-lg shadow-indigo-500/30">1</span>
                  {t.step1Title}
                </h2>
                <p className="text-neutral-400 mb-6 text-sm">{t.step1Desc}</p>
                
                {!config.productImage ? (
                  <label className="group relative cursor-pointer block">
                    <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 opacity-20 group-hover:opacity-40 blur transition duration-500" />
                    <div className="relative flex flex-col items-center justify-center gap-4 rounded-xl bg-neutral-900 border-2 border-dashed border-white/10 group-hover:border-indigo-500/50 h-96 transition-all">
                      <div className="p-4 rounded-full bg-neutral-800 group-hover:scale-110 transition-transform shadow-xl">
                         <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      </div>
                      <div className="text-center">
                        <span className="block font-medium text-neutral-200 text-lg">{t.uploadPlaceholder}</span>
                        <span className="block text-sm text-neutral-500 mt-1">{t.supports}</span>
                      </div>
                    </div>
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                  </label>
                ) : (
                  <div className="relative group rounded-2xl overflow-hidden border border-white/10 bg-neutral-900 h-96 shadow-2xl">
                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                    <img src={config.productImage} alt="Product" className="relative w-full h-full object-contain z-10" />
                    
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-20 backdrop-blur-sm">
                        <button 
                          onClick={() => setConfig(prev => ({...prev, productImage: ''}))}
                          className="px-6 py-3 bg-white text-black rounded-xl font-bold hover:bg-neutral-200 transform hover:scale-105 transition-all"
                        >
                          {t.changeImage}
                        </button>
                    </div>
                  </div>
                )}
             </div>

             {/* GENERATED MATERIAL GRID (Moved here) */}
             {showResults && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <h3 className="text-sm font-bold text-neutral-400 mb-4 flex items-center justify-between">
                      <span>{t.timelineTitle}</span>
                      <span className="text-xs font-mono bg-white/10 px-2 py-1 rounded text-white">{completedVideos.length}/5</span>
                   </h3>
                   <div className={`grid gap-4 ${config.aspectRatio === '9:16' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      {frames.map((frame, idx) => (
                        <div 
                          key={frame.id}
                          className={`relative overflow-hidden rounded-xl border transition-all duration-300 bg-neutral-900/50 ${
                            frame.status === 'video_ready' 
                              ? 'border-green-500/30 ring-1 ring-green-500/20' 
                              : frame.status === 'error'
                              ? 'border-red-500/30'
                              : 'border-white/5'
                          } ${config.aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video'}`}
                        >
                           {/* Media Content */}
                           {frame.videoUrl ? (
                              <video 
                                src={frame.videoUrl} 
                                className="w-full h-full object-cover block" // Added block to remove potential inline gaps
                                muted 
                                loop 
                                autoPlay 
                                playsInline 
                              />
                           ) : frame.imageUrl ? (
                              <img src={frame.imageUrl} alt={`Scene ${idx+1}`} className="w-full h-full object-cover opacity-80 block" />
                           ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-black/40">
                                 <span className="text-xs font-mono text-neutral-600">Waiting...</span>
                              </div>
                           )}

                           {/* Status Overlay */}
                           {(frame.status === 'generating_image' || frame.status === 'generating_video') && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px] z-10">
                                 <div className="w-6 h-6 rounded-full border-2 border-white/80 border-t-transparent animate-spin" />
                              </div>
                           )}

                           {/* Label Badge */}
                           <div className="absolute top-2 left-2 z-20">
                              <span className={`px-2 py-1 rounded text-[10px] font-bold tracking-wider backdrop-blur-md shadow-sm ${
                                 frame.status === 'video_ready' ? 'bg-green-500/90 text-black' : 'bg-black/50 text-white border border-white/10'
                              }`}>
                                 {t.scene} {idx + 1}
                              </span>
                           </div>

                           {/* Individual Download Button (Only when video is ready) */}
                           {frame.status === 'video_ready' && frame.videoUrl && (
                             <button
                               onClick={(e) => {
                                 e.stopPropagation();
                                 downloadVideo(frame.videoUrl!, `adgen-scene-${idx + 1}.mp4`);
                               }}
                               className="absolute bottom-2 right-2 p-2 bg-black/50 hover:bg-white text-white hover:text-black backdrop-blur-md rounded-full transition-all z-20 group/btn border border-white/10"
                               title={t.downloadClip}
                             >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                             </button>
                           )}
                        </div>
                      ))}
                   </div>
                </div>
             )}
          </div>

          {/* RIGHT COLUMN: CONFIGURATION */}
          <div className="space-y-8 lg:sticky lg:top-24">
             <div>
                <h2 className="text-2xl font-bold mb-2 flex items-center gap-3">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-600 text-sm font-bold shadow-lg shadow-indigo-500/30">2</span>
                  {t.step2Title}
                </h2>
                <p className="text-neutral-400 mb-6 text-sm">{t.step2Desc}</p>
                
                {/* Demographic Selection */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {Object.values(Demographic).map((demo) => (
                    <button
                      key={demo}
                      onClick={() => setConfig({ ...config, demographic: demo })}
                      className={`p-4 text-sm rounded-xl border text-left transition-all ${
                        config.demographic === demo
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/20 translate-x-1'
                          : 'bg-neutral-800/50 border-white/5 text-neutral-400 hover:bg-neutral-800 hover:border-white/10 hover:text-neutral-200'
                      }`}
                    >
                      {t.demographics[demo]}
                    </button>
                  ))}
                </div>

                {/* Aspect Ratio Selection */}
                <h3 className="text-sm font-bold text-neutral-300 mb-3">{t.aspectRatioTitle}</h3>
                <div className="grid grid-cols-2 gap-3">
                   <button
                      onClick={() => setConfig({ ...config, aspectRatio: '16:9' })}
                      className={`p-3 text-sm rounded-xl border flex items-center justify-center gap-2 transition-all ${
                        config.aspectRatio === '16:9'
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/20'
                          : 'bg-neutral-800/50 border-white/5 text-neutral-400 hover:bg-neutral-800'
                      }`}
                   >
                      <div className="w-5 h-3 border border-current rounded-sm" />
                      {t.aspectRatios.landscape}
                   </button>
                   <button
                      onClick={() => setConfig({ ...config, aspectRatio: '9:16' })}
                      className={`p-3 text-sm rounded-xl border flex items-center justify-center gap-2 transition-all ${
                        config.aspectRatio === '9:16'
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/20'
                          : 'bg-neutral-800/50 border-white/5 text-neutral-400 hover:bg-neutral-800'
                      }`}
                   >
                      <div className="w-3 h-5 border border-current rounded-sm" />
                      {t.aspectRatios.portrait}
                   </button>
                </div>

             </div>

             <div className="bg-neutral-900/50 p-6 rounded-xl border border-white/5 backdrop-blur-sm">
                <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-4">{t.pipelineTitle}</h3>
                <ol className="text-sm text-neutral-400 space-y-4">
                  <li className="flex items-center gap-3">
                    <span className="flex-shrink-0 w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"/> 
                    <span>{t.pipelineSteps[0]}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="flex-shrink-0 w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]"/> 
                    <span>{t.pipelineSteps[1]}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="flex-shrink-0 w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.5)]"/> 
                    <span>{t.pipelineSteps[2]}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="flex-shrink-0 w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]"/> 
                    <span>{t.pipelineSteps[3]}</span>
                  </li>
                </ol>
             </div>

             <button
                onClick={startGeneration}
                disabled={!config.productImage || isGenerating}
                className={`w-full py-5 font-bold rounded-xl flex items-center justify-center gap-3 transition-all transform active:scale-[0.98] ${
                  !config.productImage || isGenerating
                    ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-white/5'
                    : 'bg-white text-black hover:bg-indigo-50 hover:shadow-2xl hover:shadow-indigo-500/20'
                }`}
              >
                {isGenerating ? (
                   <>
                     <div className="w-5 h-5 rounded-full border-2 border-neutral-400 border-t-black animate-spin" />
                     {t.generatingBtn}
                   </>
                ) : (
                   <>
                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                     {t.generateBtn}
                   </>
                )}
              </button>
          </div>
        </div>

        {/* RESULTS SECTION: FINAL VIDEO (Moved to bottom) */}
        {showResults && completedVideos.length > 0 && (
           <div className="mt-24 animate-in fade-in slide-in-from-bottom-12 duration-700">
              <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-16" />
              
              <div className="mb-20">
                <h2 className="text-3xl font-bold mb-8 text-center bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60">{t.finalTitle}</h2>
                {/* 
                  Strict Aspect Ratio Container
                  Added 'aspect-video' or 'aspect-[9/16]' to force shape. 
                  Removed 'max-w' constraints that might conflict with aspect ratio logic in some flex contexts, 
                  but kept max-w to keep it sane on desktop.
                */}
                <div className={`mx-auto shadow-2xl shadow-indigo-500/10 rounded-xl overflow-hidden ring-1 ring-white/10 ${
                    config.aspectRatio === '9:16' ? 'max-w-sm aspect-[9/16]' : 'max-w-4xl aspect-video'
                }`}>
                  <SeamlessPlayer videoUrls={completedVideos} lang={lang} />
                </div>
                <div className="text-center mt-6 text-neutral-500 text-sm font-mono">
                  {t.finalMeta.replace('20s', `${completedVideos.length * 4}s`)}
                </div>
              </div>
           </div>
        )}

      </main>
    </div>
  );
};

export default App;