import {NearbyChoices, SwapChoice} from './components/CompareChoices';

import React, { useState, useEffect, useMemo } from 'react';
import { Swords, MoreHorizontal, MonitorDown } from 'lucide-react';
import './mobile.css';
import './depth.css';
import { Search, Filter, X, Map as MapIcon, List as ListIcon, FileText, TrainFront, BookOpen, ChevronDown, ChevronUp, Tag, Trash2, MapPin, Check, ArrowLeft, ArrowRight, Palette, SlidersHorizontal, Plus, CheckSquare, MessageCircle, BarChart3 } from 'lucide-react';
import { EstateProject, FilterState, RabbitVerdict } from './types';
import unvisited from './components/unvisited.json';
import { marketEnd, matchesMarket } from './components/Market';
import { fetchProjects } from './services/sheetService';
import RabbitMap from './components/RabbitMap';
import ProjectList from './components/ProjectList';
import ProjectDrawer from './components/ProjectDrawer';
import CompareWidget from './components/CompareWidget';
import CompareModal from './components/CompareModal';
import AskRabbitModal from './components/AskRabbitModal';
import GuideModal from './components/GuideModal';
import LifeGuide from './components/LifeGuide';
import InstallPwaPrompt from './components/InstallPwaPrompt';
import RegionInsightsModal from './components/RegionInsightsModal';
import { APP_TITLE, ICON_DESKTOP_APP, ICON_MOBILE_APP, ICON_DESKTOP_WEB, ICON_MOBILE_WEB } from './constants';
import { FluentEmoji, TextWithFluentEmojis } from './utils/fluentEmoji';

export type ThemeColor = 'pink' | 'sky' | 'dark';

// Region Keywords Constants
const areas = ['新北市', '桃園市', '其他縣市', '全部'] as const;
const areaColors = {
  新北市: ['N', '#fce7f3', '#e63991'],
  桃園市: ['T', '#dcfce7', '#149c55'],
  其他縣市: ['＋', '#dbeafe', '#447cde'],
  全部: ['全', '#ffedd5', '#db721e'],
};
const areaName = (region: string) => region === '全部' ? '全部顯示' : region;
function areaFor(p: EstateProject) {
  const location = (p.address || '').trim().replace(/^\d{3,6}\s*/, '') + ' ' + p.region;
  const city = location.match(/新北市|桃園市|[台臺]北市|基隆市|新竹[縣市]|宜蘭縣|[台臺]中市|高雄市|[台臺]南市/);
  if (city) return city[0] === '新北市' || city[0] === '桃園市' ? city[0] : '其他縣市';
  if (/新北|板橋|三重|中和|永和|新莊|土城|蘆洲|汐止|樹林|鶯歌|三峽|淡水|林口|泰山|五股|八里|深坑|新店|瑞芳|三芝|石門|金山|萬里|平溪|雙溪|貢寮|石碇|坪林|烏來|A9(?!\d)/i.test(p.region)) return '新北市';
  if (/桃園|中壢|平鎮|八德|楊梅|蘆竹|南崁|大園|龜山|龍潭|觀音|新屋|青埔|大溪|內壢|復興區|A(?:[78]|1[0-9]|2[0-3])(?!\d)/i.test(p.region)) return '桃園市';
  return '其他縣市';
}
const initialFilters: FilterState = {
    visit:'all',
    region: '全部',
    search: '',
    selectedMaterials: [],
    publicRatioMax: '',
    totalUnitsMin: '',
    totalUnitsMax: '',
    baseAreaMin: '',
    baseAreaMax: '',
    managementFeeMax: '',
    floorHeightMin: ''
};

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [allProjects, setAllProjects] = useState<EstateProject[]>([]); 
  const [projects, setProjects] = useState<EstateProject[]>([]); 
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLifeOpen, setIsLifeOpen] = useState(false);
  
  const [mobileView, setMobileView] = useState<'list' | 'map'>('map');
  const [phone, setPhone] = useState(() => matchMedia('(max-width: 767px)').matches);
  const installAction = React.useRef<() => void>(() => {});
  const [installTip, setInstallTip] = useState('');
  const [panel, setPanel] = useState<'pk' | 'more' | null>(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const mq = matchMedia('(max-width: 767px)');
    const resize = () => { setPhone(mq.matches); setPanel(null); };
    mq.addEventListener('change', resize);
    return () => mq.removeEventListener('change', resize);
  }, []);
  useEffect(() => {
    if (!notice || selectedId) return;
    const timer = window.setTimeout(() => setNotice(''), 2300);
    return () => window.clearTimeout(timer);
  }, [notice, selectedId]);
  
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const rememberScore = React.useCallback((id:string) => {
    setRevealed(prev => prev.has(id) ? prev : new Set(prev).add(id));
  }, []);
  const [keepPK, setKeepPK] = useState(false);
  const [compareList, setCompareList] = useState<EstateProject[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isRegionInsightsOpen, setIsRegionInsightsOpen] = useState(false);

  // Welcome Modal State
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(true);


  // Sidebar Filter Modal State
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);


  const [showMRT, setShowMRT] = useState(true);
  
  // Separate states for expanding sections
  const [isMaterialFilterExpanded, setIsMaterialFilterExpanded] = useState(false);
  const [isAdvancedFilterExpanded, setIsAdvancedFilterExpanded] = useState(false);

  // Theme State
  const [theme, setTheme] = useState<ThemeColor>('pink');

  // Custom Filter Input State
  const [materialInput, setMaterialInput] = useState('');

  const [filters, setFilters] = useState<FilterState>(initialFilters);

  // Initial Fetch
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const data = await fetchProjects();
      const key = (name:string) => name.normalize('NFKC').toLowerCase().replace(/[\s·．-]/g,'');
      const existing = new Set(data.map(p=>key(p.name)));
      const extra: EstateProject[] = unvisited.filter(p=>!existing.has(key(p.name))).map(p=>({
        ...p, mainSquareFootage: 'mainSquareFootage' in p ? p.mainSquareFootage || '' : '',
        developer:'', priceInfo:'', verdict:'', reason:'', shortComment:'', showOnMap:true,
        sellingPoint:marketEnd.slice(0,4)+' 年住宅成交 '+p.annualSales+' 筆'
      }));
      setAllProjects([...data,...extra]);
      // Don't set displayed projects yet, wait for welcome screen
      setLoading(false);
    };
    init();
  }, []);

  // Sync Body Background with Theme
  useEffect(() => {
    let bgColor = '#fff0f5'; // pink
    if (theme === 'sky') bgColor = '#f0f9ff';
    if (theme === 'dark') bgColor = '#C6D2C2'; // Soft Forest Green

    document.body.style.backgroundColor = bgColor;
    document.body.classList.remove('theme-pink', 'theme-sky', 'theme-dark');
    document.body.classList.add(`theme-${theme}`);
  }, [theme]);

  // 🔙 Handle Browser Back Button
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (selectedId) setSelectedId(null);
      if (isCompareModalOpen) setIsCompareModalOpen(false);
      if (isLifeOpen) setIsLifeOpen(false);
      if (isAskModalOpen) setIsAskModalOpen(false);
      if (isGuideOpen) setIsGuideOpen(false);
      if (isRegionInsightsOpen) setIsRegionInsightsOpen(false);
      if (isFilterModalOpen) setIsFilterModalOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [selectedId, isCompareModalOpen, isLifeOpen, isAskModalOpen, isGuideOpen, isRegionInsightsOpen, isFilterModalOpen]);

  const areaCounts = useMemo(() => {
    const counts = { 新北市: 0, 桃園市: 0, 其他縣市: 0, 全部: allProjects.length };
    for (const project of allProjects) counts[areaFor(project)]++;
    return counts;
  }, [allProjects]);

  // Helper to extract numbers from string
  const parseNumber = (str: string | undefined): number => {
    if (!str) return 0;
    const match = str.match(/(\d+(\.\d+)?)/);
    return match ? parseFloat(match[0]) : 0;
  };

  const { filteredProjects, outsideCount, visitCounts } = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    let outsideCount = 0;
    const visitCounts = {all:0, visited:0, pending:0};
    
    const filteredProjects = projects.filter(p => {
      // 1. Region Filter
      const area = areaFor(p);
      const matchesRegion = filters.region === '全部' ||
        (areas.some(value => value === filters.region) ? area === filters.region : p.region === filters.region);
      
      // 2. Text Search
      const contentToSearch = [
        area, p.region,
        p.name,
        p.address,
        p.developer,
        p.materialTags,
        p.sellingPoint,
        p.reason,
        p.constructionType,
        p.submitter?.name || '' // Add submitter search
      ].join(' ').toLowerCase();
      const matchesSearch = contentToSearch.includes(query) || matchesMarket(p.name, query);
      
      // 3. Custom Keyword Filter
      const matchesMaterials = filters.selectedMaterials.length === 0 || filters.selectedMaterials.every(selectedTag => {
        const projectTags = ((p.materialTags || '') + (p.constructionType || '') + (p.sellingPoint || '')).toLowerCase();
        const tagLower = selectedTag.toLowerCase();
        if (selectedTag === 'Panasonic (國際牌)') return projectTags.includes('panasonic') || projectTags.includes('國際牌');
        if (selectedTag === 'Electrolux (伊萊克斯)') return projectTags.includes('electrolux') || projectTags.includes('伊萊克斯');
        return projectTags.includes(tagLower) || matchesMarket(p.name, tagLower);
      });

      // 4. Advanced Numeric Filters
      let matchesAdvanced = true;

      if (filters.publicRatioMax) {
        const pRatio = parseNumber(p.publicRatio);
        const filterRatio = parseFloat(filters.publicRatioMax);
        if (pRatio > 0 && !isNaN(filterRatio)) {
          if (pRatio > filterRatio) matchesAdvanced = false;
        }
      }

      if (matchesAdvanced) {
        const pUnits = parseNumber(p.totalUnits);
        if (filters.totalUnitsMin) {
           const min = parseFloat(filters.totalUnitsMin);
           if (pUnits > 0 && !isNaN(min) && pUnits < min) matchesAdvanced = false;
        }
        if (matchesAdvanced && filters.totalUnitsMax) {
           const max = parseFloat(filters.totalUnitsMax);
           if (pUnits > 0 && !isNaN(max) && pUnits > max) matchesAdvanced = false;
        }
      }

      if (matchesAdvanced) {
        const pBase = parseNumber(p.baseArea);
        if (filters.baseAreaMin) {
           const min = parseFloat(filters.baseAreaMin);
           if (pBase > 0 && !isNaN(min) && pBase < min) matchesAdvanced = false;
        }
        if (matchesAdvanced && filters.baseAreaMax) {
           const max = parseFloat(filters.baseAreaMax);
           if (pBase > 0 && !isNaN(max) && pBase > max) matchesAdvanced = false;
        }
      }

      if (matchesAdvanced && filters.managementFeeMax) {
        const pFee = parseNumber(p.managementFee);
        const maxFee = parseFloat(filters.managementFeeMax);
        if (pFee > 0 && !isNaN(maxFee) && pFee > maxFee) matchesAdvanced = false;
      }

      if (matchesAdvanced && filters.floorHeightMin) {
        const pHeight = parseNumber(p.floorHeightMeters || p.floorHeight);
        const minHeight = parseFloat(filters.floorHeightMin);
        if (pHeight > 0 && !isNaN(minHeight) && pHeight < minHeight) matchesAdvanced = false;
      }

      const matches = matchesSearch && matchesMaterials && matchesAdvanced;
      const status = p.annualSales ? 'pending' : 'visited';
      if (matches && matchesRegion) {
        visitCounts.all++;
        visitCounts[status]++;
      }
      if (filters.visit !== 'all' && filters.visit !== status) return false;
      if (matches && !matchesRegion) outsideCount++;
      return matchesRegion && matches;
    });
    return { filteredProjects, outsideCount, visitCounts };
  }, [projects, filters]);

  const selectedProject = useMemo(() => 
    projects.find(p => p.id === selectedId) || null
  , [projects, selectedId]);

  const [walkingId, setWalkingId] = useState<string | null>(null);
  const walking = phone && !!selectedId && walkingId === selectedId;
  const finishWalk = React.useCallback((id:string) => {
    setWalkingId(current => current === id ? null : current);
  }, []);
  useEffect(() => {
    if (!walking) { setWalkingId(null); return; }
    // Also open for insight links to projects outside the current map filter.
    const timer = window.setTimeout(() => finishWalk(selectedId!), 2800);
    return () => window.clearTimeout(timer);
  }, [walking, selectedId, finishWalk]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleAddMaterial = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!materialInput.trim()) return;
    
    const newTag = materialInput.trim();
    if (!filters.selectedMaterials.includes(newTag)) {
      setFilters(prev => ({
        ...prev,
        selectedMaterials: [...prev.selectedMaterials, newTag]
      }));
    }
    setMaterialInput('');
  };

  const handleRemoveMaterial = (tag: string) => {
    setFilters(prev => ({
      ...prev,
      selectedMaterials: prev.selectedMaterials.filter(t => t !== tag)
    }));
  };

  // 🌟 New Submission Handler
  const handleProjectSelect = (id: string) => {
    if (id === selectedId) { finishWalk(id); return; }
    setWalkingId(phone && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      filteredProjects.some(p => p.id === id) ? id : null);
    setSelectedId(id);
    setMobileView('map');
    try {
      window.history.pushState({ drawer: id }, '', `#project-${id}`);
    } catch (e) {
      console.warn("History API restricted", e);
    }
  };

  const handleCloseDrawer = () => {
    if (window.history.state?.drawer) {
      window.history.back();
    } else {
      setSelectedId(null);
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) { console.warn(e); }
    }
  };

  const readyPK = React.useRef<HTMLDialogElement>(null);
  const [pendingPK, setPendingPK] = useState<EstateProject | null>(null);
  const handleAddToCompare = (project: EstateProject) => {
    if (compareList.some(p => p.id === project.id)) return;
    if (compareList.length >= 3) {
      setPendingPK(project);
      return;
    }
    if (!compareList.some(p => p.id === project.id)) {
      setCompareList(prev => [...prev, project]);
      if (compareList.length === 2) {
        setNotice('');
        readyPK.current?.showModal();
      } else if (phone) setNotice('已加入' + project.name + (compareList.length ? '，可以 PK 囉！' : '，點下方 PK 看看附近有沒有推薦！'));
    }
  };

  const suggestions = compareList.length > 0 && compareList.length < 3 ? <NearbyChoices selected={compareList} projects={allProjects} onAdd={handleAddToCompare}/> : null;

  const handleRemoveFromCompare = (id: string) => {
    setCompareList(prev => prev.filter(p => p.id !== id));
    setNotice('');
  };

  const handleClearCompare = () => {
    setCompareList([]);
  };

  const toggleTheme = () => {
    setTheme(prev => {
      if (prev === 'pink') return 'sky';
      if (prev === 'sky') return 'dark';
      return 'pink';
    });
  };

  const handleOpenFilterModal = () => {
    setKeepPK(false);
    setIsFilterModalOpen(true);
  };
  const chooseArea = (region: string, expandSearch = false) => {
    setProjects(allProjects);
    if (expandSearch) {
      setFilters(prev => ({ ...prev, region }));
    } else if (region !== filters.region) {
      setFilters({ ...initialFilters, region });
      if (!keepPK) handleClearCompare();
    }
    setSelectedId(null);
    setIsFilterModalOpen(false);
    if (isWelcomeOpen) {
      setIsWelcomeOpen(false);
      if (phone) setMobileView('map');
      else setIsGuideOpen(true);
    }
  };
  const handleSelectInsightRegion = (region: string) => {
    setProjects(allProjects);

    setFilters({ ...initialFilters, region });
    setSelectedId(null);
    setMobileView('list');
    setIsRegionInsightsOpen(false);
    setIsWelcomeOpen(false);
  };

  const handleSelectInsightProject = (id: string) => {
    setIsRegionInsightsOpen(false);
    setIsWelcomeOpen(false);
    handleProjectSelect(id);
  };



  const mainContainerClass = theme === 'pink' ? 'bg-[#FFEFF6]' : theme === 'sky' ? 'bg-[#F0F9FF]' : 'bg-[#C6D2C2]';
  const sidebarClass = theme === 'pink' ? 'bg-[#fff8f2] border-[#f1ded5]' : theme === 'sky' ? 'bg-[#F0F9FF] border-sky-100' : 'bg-[#C6D2C2] border-white/10';
  const inputStyle = `w-full px-3 py-2 rounded-xl text-sm font-bold border-2 outline-none transition-colors ${theme === 'dark' ? 'bg-night-800 border-night-600 text-night-200 focus:border-night-pink-primary' : `bg-white border-stone-200 text-stone-600 ${theme === 'pink' ? 'focus:border-pink-300' : 'focus:border-sky-300'}`}`;
  const labelStyle = `text-xs font-bold mb-1 block ${theme === 'dark' ? 'text-night-300' : 'text-stone-400'}`;
  const hasAdvancedFilters = !!filters.publicRatioMax || !!filters.totalUnitsMin || !!filters.totalUnitsMax || !!filters.baseAreaMin || !!filters.baseAreaMax || !!filters.managementFeeMax || !!filters.floorHeightMin;

  const hasConditions = filters.visit !== 'all' || hasAdvancedFilters || filters.selectedMaterials.length > 0;
  const activeFilterNames = [
    filters.visit !== 'all' && (filters.visit === 'visited' ? '已實訪' : '還沒看'),
    filters.region !== initialFilters.region && filters.region,
    filters.selectedMaterials.length > 0 && '建材',
    filters.search.trim() && '關鍵字',
    hasAdvancedFilters && '進階條件',
  ].filter(Boolean).join('、');
  const restoreMap = () => {
    setProjects(allProjects);
    setFilters({ ...initialFilters });
    setSelectedId(null);
    setMobileView('map');
  };
  const areaPicker = (
    <div className="w-full max-w-sm text-center">
      <p className="text-sm font-bold mb-4">粉粉兔主要收錄新北市和桃園市的建案唷！</p>
      {!isWelcomeOpen && <div className="text-sm mb-3">
        <p>換區會清除搜尋和篩選{compareList.length && !keepPK ? '，並清空 PK' : ''}。</p>
        {compareList.length > 0 && <label className="inline-flex gap-2 items-center py-2 cursor-pointer">
          <input type="checkbox" checked={keepPK} onChange={e => setKeepPK(e.target.checked)}/>
          保留已選的 {compareList.length} 案，跨區 PK
        </label>}
      </div>}
      <div className="grid grid-cols-2 gap-3">
        {areas.map(area => (
          <button key={area} onClick={() => chooseArea(area)}
            aria-pressed={!isWelcomeOpen && filters.region === area}
            style={{ borderColor: theme === "dark" ? areaColors[area][2] : areaColors[area][1] }}
            className={`raised-card rounded-2xl border-[3px] py-4 shadow-sm hover:-translate-y-0.5 transition active:scale-95 hover:shadow-md
              ${theme === 'dark' ? 'bg-night-700 text-[#263F35] border-night-600' : theme === 'sky' ? 'bg-white border-sky-100 text-sky-800' : 'bg-white border-pink-100 text-[#674644]'}
              ${!isWelcomeOpen && filters.region === area ? 'ring-2 ring-offset-1 ring-pink-400' : ''}`}>
            <span className="flex items-center justify-center gap-2 font-bold text-[15px]">
              <span aria-hidden="true" className="grid place-items-center rounded-full w-8 h-8 text-sm" style={{ background: areaColors[area][1], color: areaColors[area][2] }}>{areaColors[area][0]}</span>
              {areaName(area)}
            </span>
            <span className="inline-block mt-2.5 rounded-full px-3 py-1 text-[11px] tracking-wider font-bold bg-stone-100 text-stone-600">{areaCounts[area]} 案</span>
          </button>
        ))}
      </div>
      <p className="text-xs mt-4 opacity-80">想看中壢、林口等小區域，直接搜尋地名就好囉。</p>
    </div>
  );
  const emptyHint = !filteredProjects.length && !loading && !isWelcomeOpen && (
    <div role="status" className="text-sm text-center font-bold space-y-2 p-3 rounded-2xl bg-white text-stone-700 shadow-sm">
      {outsideCount > 0 ? (
        <button className="text-pink-700 py-1" onClick={() => chooseArea('全部', true)}>
          {areaName(filters.region)}沒有符合的建案，其他區有 {outsideCount} 案 · 查看全區 →
        </button>
      ) : (
        <p>{hasConditions ? '全區都沒有符合的建案，篩選條件可能太嚴囉。' : filters.search.trim() ? '全區都找不到，試試縮短案名或換個關鍵字。' : '目前沒有可顯示的建案。'}</p>
      )}
      <div className="flex flex-wrap gap-3 justify-center text-pink-700">
        {hasConditions && <button onClick={() => setFilters(prev => ({ ...initialFilters, search: prev.search, region: prev.region }))}>清除篩選條件</button>}
        {filters.search.trim() && <button onClick={() => setFilters(prev => ({ ...prev, search: '' }))}>清除搜尋</button>}
        {activeFilterNames && <button onClick={restoreMap}>一鍵清空，恢復全地圖 🐰</button>}
      </div>
    </div>
  );

  return (
    <div data-depth={theme} className={`h-[100dvh] flex flex-col text-[#5A463D] overflow-hidden relative ${mainContainerClass} transition-colors duration-500`}>
      
      {loading && (
        <div className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center transition-colors duration-500 ${theme === 'pink' ? 'bg-[#fff0f5]' : theme === 'sky' ? 'bg-[#f0f9ff]' : 'bg-[#C6D2C2]'}`}>
           <WelcomeModel theme={theme}/>
           <h2 className={`text-xl font-black tracking-widest ${theme === 'pink' ? 'text-pink-500' : theme === 'sky' ? 'text-sky-500' : 'text-white'}`}>
              粉粉兔準備中...
           </h2>
        </div>
      )}

      {isWelcomeOpen && !loading && (
        <div className={`fixed inset-0 z-[6000] ${mainContainerClass} flex flex-col items-center p-6 overflow-y-auto ${theme === 'dark' ? 'text-night-200' : 'text-stone-600'}`}>
           <div className="mt-auto flex flex-col items-center shrink-0">
             <WelcomeModel theme={theme}/>
             <h1 className={`text-3xl font-black ${theme === 'dark' ? 'text-night-200' : theme === 'pink' ? 'text-pink-500' : 'text-sky-500'} mb-2 tracking-wide text-center`}>粉粉兔看房地圖</h1>
             <BrandCaption/>
           </div>
           
           <div className="mb-auto w-full max-w-sm pt-3">{areaPicker}</div>
        </div>
      )}
      {isFilterModalOpen && (
        <div className="fixed inset-0 z-[7000] bg-black/40 backdrop-blur-sm grid place-items-center p-4" onClick={() => setIsFilterModalOpen(false)}>
          <section role="dialog" aria-modal="true" aria-label="切換區域" onClick={e => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl p-5 max-h-[90dvh] overflow-y-auto shadow-xl ${sidebarClass} ${theme === 'dark' ? 'text-night-200' : 'text-stone-600'}`}>
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-black text-lg">切換區域</h2>
              <button aria-label="關閉" onClick={() => setIsFilterModalOpen(false)}><X /></button>
            </div>
            {areaPicker}
          </section>
        </div>
      )}

      <header className={`town-brand ${theme==="pink"?"rose-top":""} ${theme === 'dark' ? 'bg-night-800 border-night-700' : 'bg-white border-b-4'} shadow-sm px-4 md:px-6 py-3 z-20 flex items-center justify-between gap-4 border-b-4 ${theme === 'pink' ? 'border-pink-100' : theme === 'sky' ? 'border-sky-100' : 'border-white/20'} shrink-0 transition-colors duration-500`}>
        <div className="brand-home flex items-center cursor-pointer" role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setIsWelcomeOpen(true)}}} onClick={() => setIsWelcomeOpen(true)}>
          <div className="brand-mascot relative shrink-0">
            <img src={theme==='dark'?'/fen-sun.png':theme==='sky'?'/bing-map.png':'/fen.png'} alt="" className="w-full h-full object-contain" />
            <MapPin aria-hidden="true" className="brand-pin" fill="currentColor"/>
          </div>
          <div className="brand-type">
            <h1><span>{APP_TITLE.slice(0,3)}</span>{APP_TITLE.slice(3)}<small>2.0</small></h1>
            <div lang="en">RABBITPINKPINK</div>
            <BrandCaption/>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3 relative">
          <button 
            aria-label="區域情報" onClick={() => setIsRegionInsightsOpen(true)}
            className={`flex items-center gap-2 border-2 ${theme === 'pink' ? 'bg-white border-pink-200 text-pink-500 hover:bg-pink-50' : theme === 'sky' ? 'bg-white border-sky-200 text-sky-500 hover:bg-sky-50' : 'bg-white border-[#728A7A] text-[#728A7A] hover:bg-[#728A7A]/10'} px-3 py-1.5 md:px-4 md:py-2 rounded-2xl font-bold text-sm transition-all shadow-sm shrink-0`}
          >
            <BarChart3 size={18} />
            <span className="hidden md:inline">區域情報</span>
          </button>

          <button 
            aria-label="生活機能" title="生活機能" onClick={() => setIsLifeOpen(true)}
            className={`flex items-center gap-2 border-2 ${theme === 'pink' ? 'bg-white border-pink-200 text-pink-500 hover:bg-pink-50' : theme === 'sky' ? 'bg-white border-sky-200 text-sky-500 hover:bg-sky-50' : 'bg-white border-[#728A7A] text-[#728A7A] hover:bg-[#728A7A]/10'} px-3 py-1.5 md:px-4 md:py-2 rounded-2xl font-bold text-sm transition-all shadow-sm shrink-0`}
          >
            <MapPin size={18} />
            <span className="hidden md:inline">生活機能</span>
          </button>

          <button 
            aria-label="教戰手冊" onClick={() => setIsGuideOpen(true)}
            className={`flex items-center gap-2 border-2 ${theme === 'pink' ? 'bg-white border-pink-200 text-pink-500 hover:bg-pink-50' : theme === 'sky' ? 'bg-white border-sky-200 text-sky-500 hover:bg-sky-50' : 'bg-white border-[#728A7A] text-[#728A7A] hover:bg-[#728A7A]/10'} px-3 py-1.5 md:px-4 md:py-2 rounded-2xl font-bold text-sm transition-all shadow-sm shrink-0`}
          >
            <BookOpen size={18} />
            <span className="hidden md:inline">教戰手冊</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        <div className={`${theme === "pink" ? "rose-sidebar" : ""} max-md:min-h-0 w-full md:w-[400px] lg:w-[450px] h-full flex-col ${sidebarClass} md:border-r shadow-xl z-10 ${mobileView === 'list' ? 'flex' : 'hidden md:flex'}`}>
          
          <div className="phone-search p-4 md:p-6 pb-2 space-y-4 shrink-0 transition-all duration-300 z-20 relative">
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                   <button 
                      onClick={handleOpenFilterModal}
                      className={`w-full px-4 py-3 rounded-2xl border-2 ${theme === 'pink' ? 'bg-white border-pink-100' : theme === 'sky' ? 'bg-white border-sky-100' : 'bg-night-800 border-white/50 text-night-200'} flex items-center justify-between font-bold shadow-sm active:scale-95 transition-all`}
                   >
                      <span className="truncate">
                         {areaName(filters.region)}
                      </span>
                      <ChevronDown size={20} className={theme === 'dark' ? 'text-night-400' : 'text-stone-400'} />
                   </button>
                </div>
              </div>

              <form onSubmit={handleSearch} className="flex gap-2">
                <input 
                  type={phone ? "search" : "text"} aria-label="搜尋地區、建案、建材或特色" 
                  placeholder={phone ? "搜尋地區、建案、建材" : "搜尋地區、建案、建材或特色..."} 
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({...prev, search: e.target.value}))}
                  className={`flex-1 px-4 py-3 rounded-2xl border-2 ${theme === 'pink' ? 'border-pink-100 focus:border-pink-300 placeholder-pink-200' : theme === 'sky' ? 'border-sky-100 focus:border-sky-300 placeholder-sky-200' : 'bg-night-800 border-night-600 focus:border-night-pink-primary placeholder-night-400 text-night-200'} focus:outline-none`}
                />
                <button aria-label="搜尋" type="submit" className={`${theme === 'pink' ? 'bg-pink-400 hover:bg-pink-500' : theme === 'sky' ? 'bg-sky-400 hover:bg-sky-500' : 'bg-night-pink-primary hover:bg-night-pink-secondary text-white'} text-white px-6 rounded-2xl font-bold transition-colors shadow-sm active:scale-95`}>
                  <Search className="w-5 h-5" />
                </button>
              </form>
              {emptyHint}
              {filteredProjects.length > 0 && (filters.search.trim() || hasConditions) && (
                <div role="status" className="text-xs font-bold flex flex-wrap gap-2 items-center">
                  <span>{areaName(filters.region)} · {filteredProjects.length} 案</span>
                  {outsideCount > 0 && <button className="rounded-full bg-pink-50 text-pink-700 px-3 py-2" onClick={() => chooseArea('全部', true)}>其他區還有 {outsideCount} 案 · 查看全區 →</button>}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 md:px-6 rabbit-scroll pb-4 md:pb-0">
            <fieldset className="visit-filter">
              <legend>🐰 粉粉兔實訪狀態</legend>
              <div>
                {([['all','全部建案'],['visited','已實訪'],['pending','還沒看']] as const).map(([value,label]) =>
                  <button key={value} type="button" aria-pressed={filters.visit===value}
                    onClick={()=>{
                      setFilters(prev=>({...prev,visit:value}));
                      if(selectedProject && value!=='all' && (value==='pending')!==!!selectedProject.annualSales) setSelectedId(null);
                    }}>{label} <b>{visitCounts[value]}</b></button>
                )}
              </div>
            </fieldset>
            {phone && <div className="phone-filters">
              <button aria-expanded={isMaterialFilterExpanded} onClick={() => {setIsMaterialFilterExpanded(!isMaterialFilterExpanded); setIsAdvancedFilterExpanded(false)}}>
                <Tag size={16}/>建材篩選{filters.selectedMaterials.length ? ' (' + filters.selectedMaterials.length + ')' : ''}<ChevronDown size={14}/>
              </button>
              <button aria-expanded={isAdvancedFilterExpanded} onClick={() => {setIsAdvancedFilterExpanded(!isAdvancedFilterExpanded); setIsMaterialFilterExpanded(false)}}>
                <SlidersHorizontal size={16}/>進階篩選{hasAdvancedFilters ? ' •' : ''}<ChevronDown size={14}/>
              </button>
            </div>}
            <div style={phone && !isMaterialFilterExpanded ? {display:"none"} : undefined} className={`filter-panel rounded-2xl border-2 ${theme === 'pink' ? 'bg-white border-pink-100' : theme === 'sky' ? 'bg-white border-sky-100' : 'bg-night-800 border-white/20'} overflow-hidden shadow-sm mb-4`}>
                <button hidden={phone} style={phone ? {display:"none"} : undefined} 
                  onClick={() => setIsMaterialFilterExpanded(!isMaterialFilterExpanded)}
                  className={`w-full flex justify-between items-center p-3 transition-colors ${theme === 'pink' ? 'bg-pink-50/50 hover:bg-pink-50' : theme === 'sky' ? 'bg-sky-50/50 hover:bg-sky-50' : 'bg-night-800 hover:bg-night-700'}`}
                >
                   <div className={`flex items-center gap-2 font-bold ${theme === 'dark' ? 'text-night-200' : 'text-[#5A463D]'}`}>
                      <div className={`${theme === 'pink' ? 'bg-pink-100 text-pink-500' : theme === 'sky' ? 'bg-sky-100 text-sky-500' : 'bg-night-600 text-white'} p-1.5 rounded-full`}><Tag size={16} /></div>
                      <span>自製篩選器 {filters.selectedMaterials.length > 0 && <span className={`ml-1 px-2 py-0.5 rounded-full text-xs ${theme === 'pink' ? 'text-pink-500 bg-pink-100' : theme === 'sky' ? 'text-sky-500 bg-sky-100' : 'text-white bg-night-600'}`}>{filters.selectedMaterials.length}</span>}</span>
                   </div>
                   {isMaterialFilterExpanded ? <ChevronUp size={18} className={theme === 'dark' ? 'text-night-400' : 'text-stone-400'}/> : <ChevronDown size={18} className={theme === 'dark' ? 'text-night-400' : 'text-stone-400'}/>}
                </button>
                
                {(isMaterialFilterExpanded || filters.selectedMaterials.length > 0) && (
                   <div className={`p-4 border-t space-y-4 ${isMaterialFilterExpanded ? 'block' : 'hidden'} ${theme === 'pink' ? 'bg-white border-pink-100' : theme === 'sky' ? 'bg-white border-sky-100' : 'bg-night-800 border-white/5'}`}>
                      
                      <form onSubmit={handleAddMaterial} className="flex gap-2">
                         <input 
                           type="text"
                           value={materialInput}
                           onChange={(e) => setMaterialInput(e.target.value)}
                           placeholder="輸入關鍵字 (如: YKK, 林內, GROHE...)"
                           className={inputStyle}
                         />
                         <button 
                           type="submit"
                           disabled={!materialInput.trim()}
                           className={`shrink-0 w-10 h-10 flex items-center justify-center rounded-xl font-bold transition-all border-2 active:scale-95 ${theme === 'pink' ? 'bg-pink-100 text-pink-500 border-pink-200 hover:bg-pink-200' : theme === 'sky' ? 'bg-sky-100 text-sky-500 border-sky-200 hover:bg-sky-200' : 'bg-night-600 text-white border-night-600 hover:bg-night-700'}`}
                         >
                            <Plus size={20} />
                         </button>
                      </form>

                      {filters.selectedMaterials.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                           {filters.selectedMaterials.map(tag => (
                              <button
                                 key={tag}
                                 onClick={() => handleRemoveMaterial(tag)}
                                 className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-sm ${theme === 'pink' ? 'bg-pink-500 border-pink-500 text-white shadow-pink-200' : theme === 'sky' ? 'bg-sky-500 border-sky-500 text-white shadow-sky-200' : 'bg-night-pink-primary border-night-pink-primary text-white shadow-night-700'}`}
                              >
                                 {tag}
                                 <X size={14} className="opacity-70 group-hover:opacity-100" />
                              </button>
                           ))}
                           <button 
                             onClick={() => setFilters(prev => ({...prev, selectedMaterials: []}))}
                             className={`text-xs flex items-center gap-1 transition-colors px-2 py-1.5 rounded ml-auto ${theme === 'dark' ? 'text-night-300 hover:text-night-pink-primary' : 'text-stone-400 hover:text-red-500'}`}
                           >
                              <Trash2 size={12} /> 清除全部
                           </button>
                        </div>
                      ) : (
                        <div className={`text-xs text-center py-2 ${theme === 'dark' ? 'text-night-400' : 'text-stone-400'}`}>
                           輸入關鍵字並按下「+」來增加篩選條件 (同時符合)
                        </div>
                      )}
                   </div>
                )}
            </div>

            <div style={phone && !isAdvancedFilterExpanded ? {display:"none"} : undefined} className={`filter-panel rounded-2xl border-2 ${theme === 'pink' ? 'bg-white border-pink-100' : theme === 'sky' ? 'bg-white border-sky-100' : 'bg-night-800 border-white/20'} overflow-hidden shadow-sm mb-4`}>
                <button hidden={phone} style={phone ? {display:"none"} : undefined} 
                  onClick={() => setIsAdvancedFilterExpanded(!isAdvancedFilterExpanded)}
                  className={`w-full flex justify-between items-center p-3 transition-colors ${theme === 'pink' ? 'bg-pink-50/50 hover:bg-pink-50' : theme === 'sky' ? 'bg-sky-50/50 hover:bg-sky-50' : 'bg-night-800 hover:bg-night-700'}`}
                >
                   <div className={`flex items-center gap-2 font-bold ${theme === 'dark' ? 'text-night-200' : 'text-[#5A463D]'}`}>
                      <div className={`${theme === 'pink' ? 'bg-pink-100 text-pink-500' : theme === 'sky' ? 'bg-sky-100 text-sky-500' : 'bg-night-600 text-white'} p-1.5 rounded-full`}><SlidersHorizontal size={16} /></div>
                      <span>進階數值篩選 {hasAdvancedFilters && <span className={`ml-1 px-2 py-0.5 rounded-full text-xs ${theme === 'pink' ? 'text-pink-500 bg-pink-100' : theme === 'sky' ? 'text-sky-500 bg-sky-100' : 'text-white bg-night-600'}`}>ON</span>}</span>
                   </div>
                   {isAdvancedFilterExpanded ? <ChevronUp size={18} className={theme === 'dark' ? 'text-night-400' : 'text-stone-400'}/> : <ChevronDown size={18} className={theme === 'dark' ? 'text-night-400' : 'text-stone-400'}/>}
                </button>
                
                {(isAdvancedFilterExpanded || hasAdvancedFilters) && (
                   <div className={`p-4 border-t space-y-4 ${isAdvancedFilterExpanded ? 'block' : 'hidden'} ${theme === 'pink' ? 'bg-white border-pink-100' : theme === 'sky' ? 'bg-white border-sky-100' : 'bg-night-800 border-white/5'}`}>
                      {hasAdvancedFilters && (
                        <div className="flex justify-end">
                           <button 
                             onClick={() => setFilters(prev => ({...prev, publicRatioMax: '', totalUnitsMin: '', totalUnitsMax: '', baseAreaMin: '', baseAreaMax: '', managementFeeMax: '', floorHeightMin: ''}))}
                             className={`text-xs flex items-center gap-1 transition-colors px-2 py-1 rounded ${theme === 'dark' ? 'text-night-300 hover:text-night-pink-primary hover:bg-night-700' : 'text-stone-400 hover:text-red-500 hover:bg-stone-50'}`}
                           >
                              <Trash2 size={12} /> 重設數值
                           </button>
                        </div>
                      )}
                      
                      <div>
                         <label className={labelStyle}>公設比 (小於 %)</label>
                         <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              placeholder="例如: 34" 
                              className={inputStyle}
                              value={filters.publicRatioMax}
                              onChange={(e) => setFilters(prev => ({...prev, publicRatioMax: e.target.value}))}
                            />
                            <span className={`font-bold text-sm ${theme === 'dark' ? 'text-night-300' : 'text-stone-400'}`}>% 以下</span>
                         </div>
                      </div>

                      <div>
                         <label className={labelStyle}>管理費 (小於)</label>
                         <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              placeholder="例如: 100" 
                              className={inputStyle}
                              value={filters.managementFeeMax}
                              onChange={(e) => setFilters(prev => ({...prev, managementFeeMax: e.target.value}))}
                            />
                            <span className={`font-bold text-sm ${theme === 'dark' ? 'text-night-300' : 'text-stone-400'}`}>元/坪 以下</span>
                         </div>
                      </div>

                      <div>
                         <label className={labelStyle}>樓高 (大於)</label>
                         <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              placeholder="例如: 3.4" 
                              step="0.1"
                              className={inputStyle}
                              value={filters.floorHeightMin}
                              onChange={(e) => setFilters(prev => ({...prev, floorHeightMin: e.target.value}))}
                            />
                            <span className={`font-bold text-sm ${theme === 'dark' ? 'text-night-300' : 'text-stone-400'}`}>米 以上</span>
                         </div>
                      </div>

                      <div>
                         <label className={labelStyle}>住家戶數 (戶)</label>
                         <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              placeholder="最少" 
                              className={inputStyle}
                              value={filters.totalUnitsMin}
                              onChange={(e) => setFilters(prev => ({...prev, totalUnitsMin: e.target.value}))}
                            />
                            <span className={theme === 'dark' ? 'text-night-400' : 'text-stone-300'}>-</span>
                            <input 
                              type="number" 
                              placeholder="最多" 
                              className={inputStyle}
                              value={filters.totalUnitsMax}
                              onChange={(e) => setFilters(prev => ({...prev, totalUnitsMax: e.target.value}))}
                            />
                         </div>
                      </div>

                      <div>
                         <label className={labelStyle}>基地面積 (坪)</label>
                         <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              placeholder="最少" 
                              className={inputStyle}
                              value={filters.baseAreaMin}
                              onChange={(e) => setFilters(prev => ({...prev, baseAreaMin: e.target.value}))}
                            />
                            <span className={theme === 'dark' ? 'text-night-400' : 'text-stone-300'}>-</span>
                            <input 
                              type="number" 
                              placeholder="最多" 
                              className={inputStyle}
                              value={filters.baseAreaMax}
                              onChange={(e) => setFilters(prev => ({...prev, baseAreaMax: e.target.value}))}
                            />
                         </div>
                      </div>
                   </div>
                )}
            </div>

             <div className="flex justify-between items-center px-1 pb-3">
               {!loading && !isWelcomeOpen && (
                 <div className={`text-xs font-bold ${theme === 'pink' ? 'text-pink-700' : theme === 'sky' ? 'text-sky-300' : 'text-night-400'} tracking-wider flex items-center gap-1`}>
                    <span className={`${theme === 'pink' ? 'bg-pink-100 text-pink-500' : theme === 'sky' ? 'bg-sky-100 text-sky-500' : 'bg-night-900 text-white'} px-2 py-0.5 rounded-md`}>{filteredProjects.length}</span> 個選手存活
                 </div>
               )}
             </div>

            {loading || isWelcomeOpen ? (
              <div className="flex flex-col items-center justify-center h-64 space-y-6"></div>
            ) : (
              <ProjectList revealed={revealed} 
                projects={filteredProjects} 
                selectedId={selectedId}
                onSelect={handleProjectSelect}
                compareList={compareList}
                onAddToCompare={handleAddToCompare}
                onRemoveFromCompare={handleRemoveFromCompare}
                themeColor={theme}
              />
            )}
          </div>
        </div>

        <div className={`flex-1 max-md:min-h-0 relative p-0 h-full ${mainContainerClass} ${mobileView === 'map' ? 'flex' : 'hidden md:flex'}`}>
           <div className="w-full h-full md:p-2">
              {emptyHint && <div className="md:hidden absolute left-4 right-4 z-[1000]" style={{top:'35%'}}>{emptyHint}</div>}
              {!loading && !isWelcomeOpen && (
                <RabbitMap detailOpen={!!selectedId && !walking} 
                  filterNames={activeFilterNames} restoreMap={restoreMap}
                  projects={filteredProjects} 
                  selectedId={selectedId}
                  onSelect={handleProjectSelect}
                  onArrival={phone ? finishWalk : undefined}
                  onToggleStation={phone ? () => setShowMRT(v => !v) : undefined}
                  mobileView={mobileView}
                  compareList={compareList}
                  onAddToCompare={handleAddToCompare}
                  onRemoveFromCompare={handleRemoveFromCompare}
                  showMRT={showMRT}
                  themeColor={theme}
                />
              )}
           </div>
        </div>

        {phone && !loading && !isWelcomeOpen && !selectedId && !isCompareModalOpen && !isGuideOpen && !isRegionInsightsOpen && !isAskModalOpen && !isLifeOpen && (
          <div className="phone-dock" data-theme={theme}>
            {notice && !panel && <div role="status" className="phone-toast">{notice}</div>}
            {panel && <>
              <button className="phone-shade" aria-label="收起選單" onClick={() => setPanel(null)} />
              <section className="phone-sheet" aria-label={panel === 'pk' ? 'PK 清單' : '更多功能'}>
                <div><strong>{panel === 'pk' ? '粉粉兔 PK（' + compareList.length + '/3）' : '更多功能'}</strong>
                  <button aria-label="收起" onClick={() => setPanel(null)}><X size={18}/></button>
                </div>
                {panel === 'pk' ? <>
                  {compareList.map(item => <div key={item.id}><span>{item.name} · {item.region}</span>
                    <button aria-label={'移除' + item.name} onClick={() => handleRemoveFromCompare(item.id)}><Trash2 size={17}/></button></div>)}
                  {compareList.length < 2 && <p>{compareList.length ? '再選一個建案就能 PK 囉！' : '在建案卡點「加入 PK」，就能比較 2～3 個建案。'}</p>}
                  {suggestions}
                  <div>{compareList.length > 0 && <button onClick={handleClearCompare}>清空</button>}
                    <button className="phone-primary" onClick={() => {
                      setPanel(null);
                      if (compareList.length >= 2) setIsCompareModalOpen(true);
                      else setMobileView('list');
                    }}>{compareList.length >= 2 ? '開始 PK' : '去選建案'}</button>
                  </div>
                </> : <>
                  <button onClick={() => {setPanel(null);handleOpenFilterModal()}}><MapPin size={18}/>切換區域 · {areaName(filters.region)}</button>
                  <button onClick={toggleTheme}><Palette size={18}/>切換主題 · {theme === 'pink' ? '粉粉兔' : theme === 'sky' ? '冰冰' : '深色'}</button>
                  <button onClick={() => installAction.current()}><MonitorDown size={18}/>安裝粉粉兔</button>
                  {installTip && <p>{installTip}</p>}
                </>}
              </section>
            </>}
            <nav aria-label="看房導覽">
              <button aria-pressed={!panel && mobileView === 'map'} onClick={() => {setPanel(null);setMobileView('map')}}><MapIcon size={21}/>地圖</button>
              <button aria-pressed={!panel && mobileView === 'list'} onClick={() => {setPanel(null);setMobileView('list')}}><ListIcon size={21}/>列表</button>
              <button aria-expanded={panel === 'pk'} onClick={() => {setNotice('');setPanel(panel === 'pk' ? null : 'pk')}}><Swords size={21}/>PK {compareList.length ? '(' + compareList.length + ')' : ''}</button>
              <button aria-expanded={panel === 'more'} onClick={() => setPanel(panel === 'more' ? null : 'more')}><MoreHorizontal size={21}/>更多</button>
            </nav>
          </div>
        )}

        {!phone && !isWelcomeOpen && !selectedId && !isCompareModalOpen && !isRegionInsightsOpen && (
          <div className="fixed bottom-24 right-4 md:right-8 z-[1400] flex flex-col gap-3 pb-[env(safe-area-inset-bottom)]">
             <button 
               onClick={toggleTheme}
               className={`w-12 h-12 rounded-full shadow-lg border-2 flex items-center justify-center transition-transform active:scale-95 ${theme === 'dark' ? 'bg-night-800 border-night-700 text-night-200 hover:text-night-200' : 'bg-white border-stone-100 text-stone-500 hover:text-stone-700'}`}
               title="切換主題色 (Pink -> Sky -> Earth)"
             >
                <Palette size={24} className={theme === 'pink' ? 'text-pink-500' : theme === 'sky' ? 'text-sky-500' : 'text-night-pink-primary'} />
             </button>

             <button 
               onClick={() => setShowMRT(!showMRT)}
               className={`w-12 h-12 rounded-full shadow-lg border-2 flex items-center justify-center transition-transform active:scale-95 ${showMRT ? (theme === 'pink' ? 'bg-pink-500 border-pink-500 text-white' : theme === 'sky' ? 'bg-sky-500 border-sky-500 text-white' : 'bg-night-600 border-night-600 text-white') : (theme === 'dark' ? 'bg-night-800 border-night-700 text-night-400' : 'bg-white border-stone-100 text-stone-500')}`}
               aria-pressed={showMRT} title="捷運與台鐵"
             >
                <TrainFront size={24} />
             </button>

             <button 
               onClick={handleOpenFilterModal}
               className={`w-12 h-12 rounded-full shadow-lg border-2 flex items-center justify-center transition-transform active:scale-95 ${theme === 'dark' ? 'bg-night-800 border-night-700 text-night-300 hover:text-night-200' : 'bg-white border-stone-100 text-stone-500 hover:text-stone-700'}`}
               title="切換區域"
             >
                <MapPin size={24} />
             </button>
          </div>
        )}

      </main>

      {walking && <button className="fixed z-[1500] bottom-8 left-1/2 -translate-x-1/2 bg-white text-pink-700 font-bold px-5 py-3 rounded-full shadow-lg" onClick={() => finishWalk(selectedId!)}>直接看建案 →</button>}
      <ProjectDrawer onReveal={rememberScore} 
        project={walking ? null : selectedProject} 
        onClose={handleCloseDrawer}
        compareList={compareList}
        onAddToCompare={handleAddToCompare}
        onRemoveFromCompare={handleRemoveFromCompare}
        themeColor={theme}
      />

      <dialog ref={readyPK} aria-labelledby="ready-pk-title"
        className="rounded-3xl border-2 border-pink-100 bg-white p-5 text-center text-stone-700 shadow-xl backdrop:bg-black/40"
        style={{margin:'auto',width:'min(90vw,360px)',maxHeight:'90dvh',overflow:'auto'}}>
        <h2 id="ready-pk-title" className="text-xl font-bold text-pink-600">集滿 3 個建案囉！</h2>
        <p className="my-4 text-sm font-bold">{compareList.map(p => p.name).join(' ・ ')}</p>
        <button type="button" className="flex w-full items-center justify-center gap-2 rounded-2xl bg-pink-500 py-3 text-lg font-bold text-white shadow-md hover:bg-pink-600"
          onClick={() => {
            readyPK.current?.close();
            setPanel(null);
            setIsRegionInsightsOpen(false);
            setIsCompareModalOpen(true);
          }}><Swords size={20}/>來 PK！</button>
        <button type="button" className="mt-2 w-full py-3 font-bold" onClick={() => readyPK.current?.close()}>繼續看房</button>
      </dialog>

      {pendingPK && <SwapChoice pending={pendingPK} selected={compareList}
        close={() => setPendingPK(null)} replace={id => {
          setCompareList(prev => prev.map(p => p.id === id ? pendingPK : p));
          if (phone) setNotice('已換入' + pendingPK.name);
          setPendingPK(null);
        }}/>}
      {!phone && <CompareWidget suggestions={suggestions}
        compareList={compareList}
        onRemove={handleRemoveFromCompare}
        onClear={handleClearCompare}
        onStart={() => setIsCompareModalOpen(true)}
        themeColor={theme}
        onOpenAsk={() => setIsAskModalOpen(true)}
      />}

      <CompareModal 
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        projects={compareList}
        onOpenAsk={() => setIsAskModalOpen(true)}
        themeColor={theme}
      />

      <AskRabbitModal 
        isOpen={isAskModalOpen} 
        onClose={() => setIsAskModalOpen(false)} 
        themeColor={theme}
      />

      <RegionInsightsModal
        isOpen={isRegionInsightsOpen}
        onClose={() => setIsRegionInsightsOpen(false)}
        projects={allProjects}
        compareList={compareList}
        onSelectRegion={handleSelectInsightRegion}
        onSelectProject={handleSelectInsightProject}
        onAddToCompare={handleAddToCompare}
        onRemoveFromCompare={handleRemoveFromCompare}
        themeColor={theme}
      />

      <InstallPwaPrompt action={installAction} tip={setInstallTip} hidden={phone || isRegionInsightsOpen || isLifeOpen || isAskModalOpen || compareList.length > 0 || isWelcomeOpen || isFilterModalOpen || !!selectedId || isGuideOpen || isCompareModalOpen} />
      <GuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} themeColor={theme} />
      
      {isLifeOpen && <LifeGuide theme={theme} close={() => setIsLifeOpen(false)} />}

    </div>
  );
};

export default App;


function BrandCaption(){
  return <p className="brand-caption">地圖 × 機能 × 評分 × 建案 PK</p>;
}

function WelcomeModel({theme}:{theme:ThemeColor}){
  return <div className="welcome-model" aria-hidden="true">
    <img src={theme==="sky"?"/bing-map.png":theme==="dark"?"/sun-cover.png":"/fen-cover.png"} className={theme!=="pink"?"bing-cover":undefined} alt=""/>
  </div>;
}
