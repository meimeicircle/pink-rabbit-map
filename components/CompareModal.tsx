import { marketEnd, roomPrice, hasDecor, priceNote } from './Market';
import {nearby,categories} from '../utils/stationText';
import { splitAppealTags } from '../utils/appealTags';

import React, { useEffect, useRef, useState } from 'react';
import { EstateProject } from '../types';
import { X, Sparkles, MessageCircle, Calculator, Ruler, TreePine, Users, Zap, Crown, Download, Loader2, Coins, ArrowRightLeft, Car, CheckSquare, Square } from 'lucide-react';
import html2canvas from 'html2canvas';
import { ThemeColor } from '../App';
import { FluentEmoji, TextWithFluentEmojis } from '../utils/fluentEmoji';

const RABBIT_TITLE_IMAGE = '/assets/pk/pk-title-banner.png';
const RABBIT_REVIEW_IMAGE = '/assets/pk/rabbit-review.png';
const RABBIT_WATERMARK_IMAGE = '/assets/pk/rabbit-laptop.png';
const BING_WATERMARK_IMAGE = '/assets/pk/bing-map-stamp.png';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: EstateProject[];
  onOpenAsk: () => void;
  themeColor: ThemeColor;
}

type CalculatorInputs = {
  [projectId: string]: {
    r2Size: string;
    r2Price: string;
    r2Parking: string;
    r3Size: string;
    r3Price: string;
    r3Parking: string;
  }
};

const CompareModal: React.FC<CompareModalProps> = ({ isOpen, onClose, projects, onOpenAsk, themeColor }) => {
  const captureRef = useRef<HTMLDivElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  
  const [room, setRoom] = useState(2);
  const [showR2, setShowR2] = useState(false);
  const [showR3, setShowR3] = useState(false);
  
  // State for user inputs (Size, Unit Price, Parking Price)
  const [userInputs, setUserInputs] = useState<CalculatorInputs>({});

  useEffect(() => {
    if (isOpen) {
      setShowR2(false);
      setShowR3(false);
    }
  }, [isOpen]);


  // Share one export between the preview and the download, including in-flight work.
  const snapshot = React.useMemo<{job?: Promise<Blob>}>(() => ({}),
    [isOpen, projects, themeColor, room, showR2, showR3, userInputs]);
  const active = useRef(snapshot);
  React.useLayoutEffect(() => {
    active.current = snapshot;
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      prepare().catch(() => { snapshot.job = undefined; });
    }, showR2 || showR3 ? 650 : 160);
    return () => window.clearTimeout(timer);
  }, [snapshot]);

  if (!isOpen) return null;

  const maxScore = Math.max(...projects.map(p => p.score || 0));

  // Theme Styles
  const borderColor = themeColor === 'pink' ? 'border-pink-100' : themeColor === 'sky' ? 'border-sky-100' : 'border-night-pink-primary';
  const iconColor = themeColor === 'pink' ? 'text-pink-400' : themeColor === 'sky' ? 'text-sky-400' : 'text-night-pink-primary';
  const tagClass = themeColor === 'pink' ? 'text-pink-600 bg-pink-50 border-pink-200' : themeColor === 'sky' ? 'text-sky-600 bg-sky-50 border-sky-200' : 'text-white bg-night-600 border-night-600';
  const highlightText = themeColor === 'pink' ? 'text-pink-600' : themeColor === 'sky' ? 'text-sky-600' : 'text-night-pink-primary';
  
  const askBtnClass = themeColor === 'pink' ? 'border-pink-100 text-pink-500 hover:bg-pink-50' : themeColor === 'sky' ? 'border-sky-100 text-sky-500 hover:bg-sky-50' : 'border-night-pink-primary text-night-pink-primary hover:bg-night-pink-primary/10';
  const downloadBtnClass = themeColor === 'pink' ? 'bg-pink-500 hover:bg-pink-600 shadow-pink-200' : themeColor === 'sky' ? 'bg-sky-500 hover:bg-sky-600 shadow-sky-200' : 'bg-night-pink-primary hover:bg-night-pink-secondary shadow-stone-300';

  // Modal Background
  const modalBg = 'bg-white';
  const textMain = 'text-stone-700';
  const textMuted = 'text-stone-400';
  const tableHeaderBg = 'bg-stone-50';
  const tableCellBg = 'bg-white';
  const tableBorder = 'border-stone-200';
  const stickyColBg = 'bg-stone-50';
  const stickyBorder = 'border-stone-100';
  const footerBg = 'bg-stone-50 border-stone-100';

  // --- Calculator Logic ---
  const handleInputChange = (projectId: string, field: keyof CalculatorInputs[string], value: string) => {
    setUserInputs(prev => ({
      ...prev,
      [projectId]: {
        ...prev[projectId],
        [field]: value
      }
    }));
  };

  const calculateTotal = (sizeStr: string, priceStr: string, parkingStr: string) => {
    const size = parseFloat(sizeStr);
    const price = parseFloat(priceStr);
    const parking = parseFloat(parkingStr) || 0; // Default parking to 0 if empty
    
    if (!size || !price || isNaN(size) || isNaN(price)) return null;
    return Math.round((size * price) + parking);
  };

  const renderCalculatorCell = (project: EstateProject, type: 'r2' | 'r3') => {
    const inputs = userInputs[project.id] || { r2Size: '', r2Price: '', r2Parking: '', r3Size: '', r3Price: '', r3Parking: '' };
    const sizeKey = type === 'r2' ? 'r2Size' : 'r3Size';
    const priceKey = type === 'r2' ? 'r2Price' : 'r3Price';
    const parkingKey = type === 'r2' ? 'r2Parking' : 'r3Parking';
    
    const sizeVal = inputs[sizeKey] || '';
    const priceVal = inputs[priceKey] || '';
    const parkingVal = inputs[parkingKey] || '';
    
    const total = calculateTotal(sizeVal, priceVal, parkingVal);

    // Added 'text-right' to align numbers to the right
    const inputClass = `w-full px-2 py-1 text-xs md:text-sm border rounded-lg focus:outline-none transition-colors text-right calculator-input ${themeColor === 'dark' ? 'bg-night-800 border-night-600 text-night-200 focus:border-night-pink-primary' : `bg-stone-50 border-stone-200 text-stone-700 focus:bg-white ${themeColor === 'pink' ? 'focus:border-pink-300' : 'focus:border-sky-300'}`}`;

    return (
      <div className="flex flex-col gap-1.5 p-1">
        {/* Size Input */}
        <div className="flex items-center gap-1">
          <input 
            type="number" 
            placeholder="坪數" 
            className={inputClass}
            value={sizeVal}
            onChange={(e) => handleInputChange(project.id, sizeKey, e.target.value)}
          />
          <span className="text-[10px] text-stone-400 whitespace-nowrap">坪</span>
        </div>
        
        {/* Unit Price Input */}
        <div className="flex items-center gap-1">
          <input 
            type="number" 
            placeholder="單價" 
            className={inputClass}
            value={priceVal}
            onChange={(e) => handleInputChange(project.id, priceKey, e.target.value)}
          />
          <span className="text-[10px] text-stone-400 whitespace-nowrap">萬</span>
        </div>

        {/* Parking Price Input */}
        <div className="flex items-center gap-1">
          <div className="relative w-full">
             <input 
              type="number" 
              placeholder="車位" 
              className={`${inputClass} pl-6`}
              value={parkingVal}
              onChange={(e) => handleInputChange(project.id, parkingKey, e.target.value)}
            />
            <Car size={12} className="absolute left-1.5 top-1/2 -translate-y-1/2 text-stone-400" />
          </div>
          <span className="text-[10px] text-stone-400 whitespace-nowrap">萬</span>
        </div>

        {/* Total Price Display */}
        <div className={`mt-1 pt-2 border-t border-dashed ${themeColor === 'dark' ? 'border-night-600' : 'border-stone-200'} flex justify-between items-center calculated-total-row`}>
           <span className="text-[10px] text-stone-400 font-bold">含車總價</span>
           <span className={`font-black text-sm md:text-base ${total ? highlightText : 'text-stone-300'}`}>
             {total ? `${total.toLocaleString()} 萬` : '-'}
           </span>
        </div>
      </div>
    );
  };

  const renderSellingPointTags = (text: string) => {
    if (!text) return '-';
    // 修正：支援 "1. " 或 "1) " 以及換行符號切割
    const items = splitAppealTags(text);
    if (items.length === 0) return '-';
    return (
      <div className="flex flex-wrap gap-1.5 items-start content-start tag-container">
        {items.map((item, i) => (
          <span key={i} className={`appeal-sage tag-item inline-block max-w-full break-words text-[10px] md:text-xs font-bold border px-2 py-1 rounded-lg leading-snug whitespace-normal ${tagClass}`}>
            <TextWithFluentEmojis text={item} emojiSize={12} />
          </span>
        ))}
      </div>
    );
  };

  const allRows = [
    {id:'sales-count', label:room+'房成交筆數', icon:<Coins size={16}/>, render:(p:EstateProject)=>roomPrice(p.name,room,'count')},
    {id:'unit-price', label:room+'房一般均價（萬/坪）', icon:<Coins size={16}/>, render:(p:EstateProject)=>roomPrice(p.name,room,'unit')},
    {id:'total-price', label:room+'房一般總價（萬）', icon:<Calculator size={16}/>, render:(p:EstateProject)=>roomPrice(p.name,room,'total')},
    ...(projects.some(p=>hasDecor(p.name,room)) ? [{id:'decor-price',label:room+'房含裝潢均價（萬/坪）',icon:<Coins size={16}/>,render:(p:EstateProject)=>roomPrice(p.name,room,'decor')}] : []),
    { id: 'r2', isCalculator: true, label: '2房試算', icon: <Calculator size={16} />, render: (p: EstateProject) => renderCalculatorCell(p, 'r2') },
    { id: 'r3', isCalculator: true, label: '3房試算', icon: <Calculator size={16} />, render: (p: EstateProject) => renderCalculatorCell(p, 'r3') },
    { id: 'base', label: '基地', icon: <Ruler size={16} />, render: (p: EstateProject) => <span className={`font-bold ${textMain}`}>{p.baseArea ? `${p.baseArea}坪` : '-'}</span> },
    { id: 'public', label: '公設', icon: <TreePine size={16} />, render: (p: EstateProject) => p.publicRatio ? `${p.publicRatio}` : '-' },
    { id: 'fee', label: '管理費', icon: <Coins size={16} />, render: (p: EstateProject) => p.managementFee ? (p.managementFee.includes('元') ? p.managementFee : `${p.managementFee}元/坪`) : '-' },
    { id: 'units', label: '戶數', icon: <Users size={16} />, render: (p: EstateProject) => p.totalUnits ? `${p.totalUnits}戶` : '-' },
    { id: 'score', label: '跑分', icon: <ArrowRightLeft size={16} />, render: (p: EstateProject) => (
        <div className="flex items-center gap-2 flex-wrap">
           <div className="flex items-center gap-1">
             <span className={`${p.annualSales?'text-sm':'text-2xl'} font-black ${p.score === maxScore && p.score && p.score > 0 ? highlightText : textMuted}`}>{p.annualSales ? '還沒看XD' : p.score || '-'}</span>
             {!p.annualSales && <span className={`text-xs ${textMuted} font-bold mt-1`}>分</span>}
           </div>
           {projects.filter(x=>x.score).length>1 && p.score === maxScore && p.score && p.score > 0 && (
             <span className="rabbit-pick-badge inline-flex items-center gap-1 rounded-full border border-pink-200 bg-pink-50 px-2 py-1 text-[10px] font-black text-pink-600">
               <Crown size={14} className="text-yellow-400 fill-yellow-400" />
               評分NO.1
             </span>
           )}
        </div>
      )
    },
    ...categories.map(({key,label},index)=>({
      id:'near-'+key,label, isCalculator:false,
      icon:<img width="22" height="22" src={'/'+key+'.png'} alt=""/>,
      render:(p:EstateProject)=>{
        const r=nearby(p)[index];
        return <div className="leading-relaxed"><strong>{r.distance}</strong><div>{r.name}</div></div>
      }
    })),
    { id: 'selling', label: '訴求', icon: <Sparkles size={16} />, render: (p: EstateProject) => renderSellingPointTags(p.sellingPoint || '') },
    { id: 'material', label: '建材', icon: <Zap size={16} />, render: (p: EstateProject) => <div className="flex min-w-0 flex-wrap gap-1.5 tag-container">{p.materialTags ? p.materialTags.split('|').map((t, i) => <span key={i} className={`tag-item max-w-full break-words text-[10px] md:text-xs px-2 py-1 rounded border bg-stone-100 border-stone-200 text-stone-600 whitespace-normal leading-tight`}>{t.trim()}</span>) : '-'}</div> },
  ];

  const visibleRows = allRows.filter(row => {
    if (row.id === 'r2' && !showR2) return false;
    if (row.id === 'r3' && !showR3) return false;
    return true;
  });

  function prepare() {
    return snapshot.job ??= renderImage();
  }

  async function renderImage() {
    const target = captureRef.current;
    if (!target) throw new Error('PK closed');
    // html2canvas measures the baseline in the host document with a 1px GIF.
    // Tailwind's block image reset puts that probe below the text.
    const probeStyle = document.createElement('style');
    probeStyle.textContent = 'body > div > img[src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"] { display: inline-block !important; }';

    try {
      // 關鍵修正：等待所有字型載入完成，避免 fallback 字型導致高度計算錯誤
      await document.fonts.ready;
      await Promise.all(
        Array.from(target.querySelectorAll('img')).map(async (image) => {
          if (!image.complete) {
            await new Promise<void>((resolve) => {
              image.addEventListener('load', () => resolve(), { once: true });
              image.addEventListener('error', () => resolve(), { once: true });
            });
          }
          if (image.decode) await image.decode().catch(() => undefined);
        })
      );

      document.head.appendChild(probeStyle);
      if (active.current !== snapshot || !target.isConnected) throw new Error('PK changed');
      const canvas = await html2canvas(target, {
        ignoreElements: el => document.body.contains(el) && !el.contains(target) && !target.contains(el),
        scale: 2, // 保持清晰度
        useCORS: true, 
        backgroundColor: null,
        logging: false,
        width: 1000, // 用戶指定寬度
        windowWidth: 1000,
        onclone: (clonedDoc) => {
           clonedDoc.querySelector('[data-depth]')?.removeAttribute('data-depth');
           clonedDoc.querySelector('.phone-pk')?.classList.remove('phone-pk');
           const element = clonedDoc.querySelector('.rabbit-capture-target') as HTMLElement;
           if (element) {
             // 設定精確的寬度與內距
              element.style.width = '1000px';
              element.style.padding = '30px';
              element.style.position = 'relative';
              element.style.backgroundColor = '#fff5f9';
              element.style.backgroundImage = 'linear-gradient(180deg, #fffafd 0%, #fff1f6 55%, #fce7f3 100%)';
             
             // --- Replace Inputs with Text for Screenshot ---
             // Only visible inputs are in the DOM, so this loop works on whatever is visible
             const originalInputs = document.querySelectorAll('.calculator-input');
             const clonedInputs = clonedDoc.querySelectorAll('.calculator-input');
             
             // Sync values and replace with text if needed
             clonedInputs.forEach((clonedInput, index) => {
                 const originalInput = originalInputs[index] as HTMLInputElement;
                 const val = originalInput ? originalInput.value : '';
                 const parent = clonedInput.parentElement;
                 
                 if (val) {
                     // Replace input with a div containing the text to ensure visibility
                     const textDiv = clonedDoc.createElement('div');
                     textDiv.textContent = val;
                     // Copy critical styles
                     textDiv.className = clonedInput.className; 
                     // Override styles to look like plain text but keep alignment
                     textDiv.style.border = 'none';
                     textDiv.style.backgroundColor = 'transparent';
                     textDiv.style.paddingRight = '0'; // Adjust padding if needed
                     textDiv.style.textAlign = 'right';
                     textDiv.style.display = 'block';
                     textDiv.style.width = '100%';
                     textDiv.style.color = '#44403c'; // Force dark color for visibility
                     textDiv.style.fontWeight = 'bold';
                     
                     if (parent) parent.replaceChild(textDiv, clonedInput);
                 } else {
                     // If hidden or empty, clear it visually (e.g. placeholder)
                     (clonedInput as HTMLInputElement).value = '';
                     clonedInput.setAttribute('value', '');
                 }
             });

             // We no longer need to manually hide rows here, because React filtering removed them from the DOM
             // prior to screenshot if they were unchecked.

             // 注入修正 CSS
             const style = clonedDoc.createElement('style');
             style.innerHTML = `
               /* === 表格佈局修正 === */
                table { 
                  width: 100% !important; 
                  table-layout: fixed !important; 
                  border-collapse: collapse !important; 
                }

                .capture-table-shell {
                  overflow: visible !important;
                  margin-top: 18px !important;
                  padding: 16px !important;
                  border: 1px solid rgba(244, 171, 199, 0.42) !important;
                  border-radius: 26px !important;
                  background: rgba(255, 255, 255, 0.96) !important;
                  box-shadow: 0 14px 28px rgba(190, 82, 126, 0.18) !important;
                }

                .capture-table-shell > div {
                  padding: 0 !important;
                }
               
               th:first-child, td:first-child { 
                 width: 100px !important; 
               }
               
               th:not(:first-child), td:not(:first-child) { 
                 width: auto !important;
                 vertical-align: middle !important; 
               }
               
               /* === 案名顯示修正 === */
               .project-name {
                  display: block !important;
                  white-space: normal !important;
                  overflow: visible !important;
                  height: auto !important;
                  line-height: 1.5 !important;
                  padding-bottom: 8px !important;
                  -webkit-line-clamp: unset !important;
               }

               .tag-container {
                  display: flex !important;
                  flex-wrap: wrap !important;
                  align-items: center !important;
                  gap: 4px !important;
               }

               .tag-item {
                  max-width: 100% !important;
                  overflow-wrap: anywhere !important;
                  line-height: 1.5 !important;
                  /* Optical centering for the 12px export font, preserving total height. */
                  padding: 2px 8px 6px !important;
                  font-family: 'jf-openhuninn', sans-serif !important;
               }

               /* 一般文字容器修正 */
               div, span, p, td {
                  white-space: normal !important;
                  word-wrap: break-word !important; 
               }
               
               .sticky { position: static !important; }
               
                th, td { 
                  border: 1px solid #f5d7e3 !important; 
                  height: auto !important;
                }

                .rabbit-pk-header {
                  background: transparent !important;
                }

                .capture-watermark {
                  display: block !important;
                  position: absolute !important;
                  left: 110px !important;
                  right: 110px !important;
                  bottom: 12px !important;
                  height: 125px !important;
                  overflow: visible !important;
                  pointer-events: none !important;
                }

                .capture-watermark img {
                  position: absolute !important;
                  opacity: 1 !important;
                  object-fit: contain !important;
                }

                .capture-watermark-rabbit {
                  height: 120px !important;
                  width: auto !important;
                  left: 0 !important;
                  bottom: 0 !important;
                }

                .capture-watermark-bing {
                  width: auto !important;
                  height: 120px !important;
                  right: 0 !important;
                  bottom: 0 !important;
                }

                .capture-footer-zone {
                  position: relative !important;
                  min-height: 132px !important;
                  margin-top: 16px !important;
                  padding: 18px 130px 8px !important;
                }

                .rabbit-review-banner {
                  position: relative !important;
                  margin-top: 0 !important;
                  max-width: 600px !important;
                  min-height: 74px !important;
                  border-color: #f7cfdf !important;
                  border-radius: 18px !important;
                  background: rgba(255, 255, 255, 0.82) !important;
                  box-shadow: 0 8px 18px rgba(190, 82, 126, 0.12) !important;
                }

                .rabbit-review-banner > img {
                  display: none !important;
                }

                .rabbit-review-banner p:first-of-type {
                  font-size: 22px !important;
                  line-height: 1.35 !important;
                }

                .rabbit-review-banner p:last-of-type {
                  font-size: 18px !important;
                  line-height: 1.45 !important;
                }

                .rabbit-review-banner::before {
                  content: '♥';
                  position: absolute;
                  left: 50%;
                  top: -15px;
                  transform: translateX(-50%);
                  color: #f5a8c4;
                  font-size: 22px;
                  line-height: 1;
                  text-shadow: 0 2px 4px rgba(190, 82, 126, 0.12);
                }
               
               ::-webkit-scrollbar { display: none; }
             `;
             clonedDoc.head.appendChild(style);
           }
        }
      });
      
      const blob = await new Promise<Blob>((resolve,reject) =>
        canvas.toBlob(data => data ? resolve(data) : reject(new Error('PNG encoding failed')), 'image/png'));
      return blob;
    } finally {
      probeStyle.remove();
    }
  }

  const handleCapture = async () => {
    setIsCapturing(true);
    try {
      const blob = await prepare();
      if (active.current !== snapshot || !captureRef.current) return;
      const image = URL.createObjectURL(blob);
      window.setTimeout(() => URL.revokeObjectURL(image), 60000);
      const link = document.createElement('a');
      link.href = image;
      link.download = `粉粉兔PK結果-${room}房-${new Date().toISOString().slice(0,10)}.png`;
      link.click();

    } catch (error) { 
      snapshot.job = undefined;
      if (active.current !== snapshot) return;
      console.error("Capture failed:", error); 
      alert("哎呀！截圖失敗了，請重試看看 🐰💦"); 
    } finally { 
      setIsCapturing(false); 
    }
  };

  return (
    <div className="phone-pk fixed inset-0 z-[3000] flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className={`${modalBg} rounded-[2rem] w-full max-w-5xl shadow-2xl border-8 ${borderColor} flex flex-col max-h-[90vh] overflow-hidden`}>
        <div className={`flex-1 overflow-y-auto rabbit-scroll ${modalBg} relative`}>
          <div role="group" aria-label="選擇實價比較房型" className="pk-room-picker" style={{'--room-color':themeColor==='sky'?'#32689c':themeColor==='dark'?'#365e50':'#b73466'} as React.CSSProperties}>
            <strong>🏠 選擇房型，比較實價</strong>
            {[1,2,3].map(r=><button key={r} disabled={isCapturing} aria-pressed={room===r}
              onClick={()=>{setRoom(r);setShowR2(false);setShowR3(false)}}
              >{room===r && <span aria-hidden="true">✓ </span>}{r} 房</button>)}
          </div>
          <div ref={captureRef} className={`rabbit-capture-target ${modalBg}`}>
            <div className="rabbit-pk-header w-full overflow-hidden border-b border-transparent bg-transparent">
              <img
                src={RABBIT_TITLE_IMAGE}
                alt="粉粉兔PK｜@threads_看房粉粉兔"
                className="block h-auto w-full mx-auto" style={{ marginTop: '-5%', marginBottom: '-5%' }}
              />
            </div>
            <div className={`text-center px-3 pt-2 ${textMain}`}>
              <strong>{room} 房實價 PK</strong>
              <div className="text-xs my-1">2020/01/01 ～ {marketEnd}</div>
            </div>
            <div className="capture-table-shell overflow-x-auto rabbit-scroll">
              <div className="inline-block min-w-full align-middle p-2 md:p-4">
              <table className={`w-full table-fixed border-collapse rounded-xl overflow-hidden shadow-sm border ${tableBorder}`}>
                <colgroup>
                  <col className="w-20 md:w-28" />
                  {projects.map(p => <col key={`col-${p.id}`} />)}
                </colgroup>
                <thead>
                  <tr>
                    <th className={`sticky left-0 z-20 w-20 md:w-28 p-2 md:p-4 text-center ${textMuted} font-medium text-xs md:text-sm ${tableHeaderBg} border-b ${tableBorder}`}><span>項目</span></th>
                    {projects.map(p => (
                      <th key={p.id} className={`min-w-0 p-2 md:p-4 text-left align-top border-b ${tableBorder} ${tableCellBg} border-l ${stickyBorder}`}>
                        {/* 加入 project-name class 以便截圖時鎖定修正 */}
                        <div className={`min-w-0 break-words text-sm md:text-lg font-bold ${textMain} mb-1 line-clamp-2 project-name`}>
                          <TextWithFluentEmojis text={p.name} emojiSize={20} />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row, idx) => (
                    <tr key={idx} data-row={row.id} className={`hover:bg-stone-50 transition-colors ${row.isCalculator ? 'calculator-row' : ''}`}>
                      <td className={`sticky left-0 z-20 w-20 md:w-28 p-2 md:p-4 border-b ${stickyBorder} ${textMuted} font-bold text-xs md:text-sm ${stickyColBg} border-r ${tableBorder} shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]`}>
                        <div className="flex flex-col items-center justify-center gap-1 text-center">
                          <div className={`w-6 h-6 md:w-8 md:h-8 rounded-full ${modalBg} border ${stickyBorder} flex items-center justify-center ${iconColor} shrink-0`}>{row.icon}</div>
                          <span className="text-[10px] md:text-xs leading-none mt-0.5">{row.label}</span>
                        </div>
                      </td>
                      {projects.map(p => (
                        <td key={p.id} data-project={p.name} className={`min-w-0 break-words p-2 md:p-4 border-b ${stickyBorder} text-xs md:text-sm ${textMain} align-middle ${tableCellBg} border-l ${stickyBorder}`}>{row.render(p)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
            <p className="text-center px-3 py-2 text-xs leading-relaxed">單價扣車位，總價含所購車位。{priceNote}</p>
            <p className="text-center px-3 py-2 text-xs leading-relaxed">生活機能為收錄地點中最近的直線距離，不計入跑分。學校位置不代表學區。超市、學校資料 © OpenStreetMap contributors</p>
            <div className="capture-footer-zone px-2 pb-2 md:px-4 md:pb-4">
              <div className="rabbit-review-banner mx-auto mt-4 flex max-w-2xl items-center justify-center gap-3 rounded-xl border border-pink-100 bg-pink-50/70 px-4 py-2.5 text-center shadow-sm">
                <img src={RABBIT_REVIEW_IMAGE} alt="粉粉兔與冰冰共同檢視" className="h-14 w-20 shrink-0 object-contain" />
                <div className="text-center">
                  <p className="text-base md:text-xl font-black text-stone-700">粉粉兔與冰冰的看房提醒</p>
                  <p className={`text-sm md:text-lg ${textMuted} font-bold leading-relaxed`}>
                    分數不代表絕對，分數低但價格也較低=合理
                  </p>
                </div>
              </div>

              <div className={`mt-3 text-center ${textMuted} text-[10px] font-bold tracking-widest uppercase opacity-60 pb-2`}>POWERED BY RABBIT PINK PINK</div>
              <div className="capture-watermark hidden" aria-hidden="true">
                <img className="capture-watermark-rabbit" src={RABBIT_WATERMARK_IMAGE} alt="" />
                <img className="capture-watermark-bing" src={BING_WATERMARK_IMAGE} alt="" />
              </div>
            </div>
          </div>
        </div>
        <button onClick={onClose} className={`absolute top-4 right-4 z-50 p-2 bg-white/50 hover:bg-white text-stone-400 hover:text-stone-600 rounded-full transition-colors shadow-sm`}><X size={24} /></button>
        <div className={`p-4 ${footerBg} border-t flex flex-col md:flex-row items-center gap-3 shrink-0 z-40`}>
           <div className="flex flex-wrap items-center gap-4 mb-2 md:mb-0 mr-auto pl-1">
             {room===2 && <button 
                onClick={() => setShowR2(!showR2)}
                className={`flex items-center gap-2 text-sm font-bold transition-colors ${showR2 ? 'text-pink-600' : 'text-stone-400'}`}
             >
                {showR2 ? <CheckSquare size={20} className="text-pink-500" /> : <Square size={20} />}
                <span>顯示2房試算</span>
             </button>}
             {room===3 && <button 
                onClick={() => setShowR3(!showR3)}
                className={`flex items-center gap-2 text-sm font-bold transition-colors ${showR3 ? 'text-pink-600' : 'text-stone-400'}`}
             >
                {showR3 ? <CheckSquare size={20} className="text-pink-500" /> : <Square size={20} />}
                <span>顯示3房試算</span>
             </button>}
           </div>
           
           <button onClick={onOpenAsk} className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl ${modalBg} border-2 ${askBtnClass} text-xs md:text-sm font-bold transition-colors shadow-sm w-full md:w-auto active:scale-95`}>
            <MessageCircle size={16} /> <span className="hidden md:inline">比完還不知道怎麼辦？</span>問粉粉兔
          </button>
          <button onClick={handleCapture} disabled={isCapturing} className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl ${downloadBtnClass} text-white text-xs md:text-sm font-bold transition-colors shadow-md w-full md:w-auto active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed`}>
            {isCapturing ? <><Loader2 size={16} className="animate-spin" /> 正在截圖中...</> : <><Download size={16} /> 下載 PK 結果圖</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CompareModal;
