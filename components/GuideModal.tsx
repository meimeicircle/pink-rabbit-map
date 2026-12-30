import GuideHeading from './GuideHeading';

import React from 'react';
import { X, BookOpen, Swords, FileSpreadsheet, CircleDollarSign, Calculator, Map, AtSign, ExternalLink, MessageCircle, Gamepad2, Search } from 'lucide-react';
import { RABBIT_AVATAR_URL } from '../constants';
import { ThemeColor } from '../App';
import { FluentEmoji } from '../utils/fluentEmoji';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeColor: ThemeColor;
}

const LINE_URL = "https://lin.ee/DE9DXd0";
const THREADS_URL = "https://www.threads.net/@rabbitpinkpink"; // Corrected URL structure
const STANDALONE_SCORER_URL = "https://rabbitpinkpinkpkgogo.meimeicircle.workers.dev/";

const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose, themeColor }) => {
  if (!isOpen) return null;

  // Background and Text colors based on Theme
  // REVERTED to White background for clarity as requested
  const modalBg = 'bg-white';
  const textMain = 'text-stone-700';
  const textMuted = 'text-stone-500';
  const textMutedLight = 'text-stone-400';
  const cardBg = 'bg-stone-50';
  const cardBorder = 'border-stone-200';
  
  // Common card style inside content
  const commonCardStyle = `${cardBg} ${cardBorder}`;

  // 中間的功能介紹列表 (移除評分器，評分器獨立放到底部)
  const features = [
    {
      title: "粉粉兔地標顏色解密",
      icon: <img src={RABBIT_AVATAR_URL} className="w-6 h-6 object-contain" alt="icon" />,
      color: `${commonCardStyle} ${themeColor === 'dark' ? 'text-night-pink-primary' : 'text-pink-500'}`,
      content: (
        <ul className={`text-xs space-y-2 font-medium mt-2 text-stone-600`}>
          <li className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-pink-500 shadow-sm border border-white"></span>
            <span>跑分：<span className="font-bold text-[#FF4E80]">90分以上</span>，<FluentEmoji emoji="😍" size={14} /> 讚讚！</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#d6c09c] shadow-sm border border-white"></span>
            <span>跑分：<span className="font-bold text-[#b09673]">80～89分</span>，<FluentEmoji emoji="😎" size={14} /> 可以欸！</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-gray-400 shadow-sm border border-white"></span>
            <span>跑分：<span className="font-bold text-gray-500">未滿80分</span>，<FluentEmoji emoji="🙈" size={14} /> 還行囉。</span>
          </li>
          <li>淺灰色半透明小屋是粉粉兔還沒看的建案，點開也能查房價、加入 PK！到列表選「還沒看」就能單獨找出來。</li>
        </ul>
      )
    },
    {
      title: "地圖與列表連動",
      icon: <Map size={20} />,
      color: `${commonCardStyle} text-purple-600`,
      content: (
        <div className={`text-xs mt-2 leading-relaxed text-stone-600`}>
          手機版可以隨時切換「地圖模式」與「列表模式」，點擊地圖上的房子，列表會<span className="font-bold text-purple-500">自動滾動</span>到該建案喔！
        </div>
      )
    },
    {
      title: "殘酷 PK 擂台",
      icon: <Swords size={20} />,
      color: `${commonCardStyle} text-orange-600`,
      content: (
        <div className={`text-xs mt-2 leading-relaxed text-stone-600`}>
          看到喜歡的建案，點擊卡片上的 <span className={`inline-flex items-center px-1 py-0.5 border rounded text-[10px] font-bold mx-1 shadow-sm bg-white border-stone-300`}><Swords size={10} className="mr-0.5"/>加入PK</span>。
          <br/>
          最多選 <strong>3</strong> 個，<span className="md:hidden">從底部「PK」打開清單，</span><span className="hidden md:inline">右下角會出現比較工具，</span>點擊「開始 PK」就能看到詳細的勝敗分析表喔！
        </div>
      )
    },
    {
      title: "生活機能",
      icon: (
        <div className="flex items-center -space-x-1">
          <FluentEmoji emoji="🐰" size={20} />
          <FluentEmoji emoji="📝" size={20} />
        </div>
      ),
      color: `${commonCardStyle} text-blue-600`,
      content: (
        <div className={`text-xs mt-2 leading-relaxed text-stone-600`}>
          預設只開啟車站。先挑喜歡的建案，再從地圖右上角打開超市、商場、公園、學校或立體道路，才不會讓小房子被擋住喔！
        </div>
      )
    },
    {
      title: "粉粉兔怎麼看房價？",
      icon: <CircleDollarSign size={20} />,
      color: `${commonCardStyle} text-yellow-600`,
      content: (
        <div className={`text-xs mt-2 leading-relaxed text-stone-600`}>
          <p>粉粉兔認為<strong>近半年成交均價</strong>較具參考價值🐰</p>
          <p className="mt-2">點開<strong>價格小卡</strong>即可查看全部成交價及各房型成交資訊，PK時也能依房型比較喔！</p>
          <p className="mt-2">地圖僅收錄<strong>預售屋成交價</strong>，新成屋請另至內政部實價登錄查詢🐰。</p>
        </div>
      )
    },
    {
      title: "萬能搜尋功能",
      icon: <Search size={20} />,
      color: `${commonCardStyle} text-emerald-600`,
      content: (
        <div className={`text-xs mt-2 leading-relaxed text-stone-600`}>
          列表不只可以搜尋<span className={`font-bold text-stone-700`}>建案名稱</span>，還可搜尋<span className="font-bold text-emerald-600">特色</span>或<span className="font-bold text-emerald-600">特殊建材</span> (ex: 防水保固、3.6m、BOSCH 等等)，快來玩玩看！<FluentEmoji emoji="😎" size={14} />
        </div>
      )
    }
  ];

  return (
    <div className="fixed inset-0 z-[5000] flex items-center justify-center bg-stone-900/50 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
      <div className={`${modalBg} rounded-[2rem] w-full max-w-2xl shadow-2xl border-4 ${themeColor === 'pink' ? 'border-pink-100' : themeColor === 'sky' ? 'border-sky-100' : 'border-night-pink-primary/20'} flex flex-col relative overflow-hidden max-h-[90vh]`}>
        
        <GuideHeading theme={themeColor} kind="manual" title="粉粉兔教戰手冊" close={onClose}/>
        {/* Content */}
        <div className="p-4 md:p-6 overflow-y-auto rabbit-scroll space-y-6">
           
           {/* 1. TOP SECTION: Follow Us / Social Media */}
           <div className={`${cardBg} border-2 ${cardBorder} rounded-2xl p-5 flex flex-col items-center gap-4 text-center shadow-sm`}>
              <div className="follow-intro">
                <div className="follow-art" aria-hidden="true">
                  <img src="/fen-follow.png" alt="" />
                </div>
                <div>
                  <h3 className={`font-bold ${textMain} text-base mb-3`}>追蹤看房粉粉兔</h3>
                  <p className={`text-xs ${textMuted} leading-relaxed`}>
                    想看詳細建案懶人包？想要知道粉粉兔怎麼看？<br/>
                    歡迎追蹤粉粉兔的 Threads 或加入 LINE 官方<FluentEmoji emoji="🐧" size={14} />
                  </p>
                </div>
              </div>
              <div className="flex gap-3 w-full justify-center">
                 <a 
                   href={THREADS_URL} 
                   target="_blank" 
                   rel="noreferrer"
                   className={`flex-1 max-w-[160px] px-4 py-3 bg-black hover:bg-stone-800 text-white text-xs md:text-sm font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2`}
                 >
                   <AtSign size={18} />
                   <span className="hidden md:inline">Threads 追蹤</span>
                   <span className="md:hidden">Threads</span>
                 </a>
                 <a 
                   href={LINE_URL} 
                   target="_blank" 
                   rel="noreferrer"
                   className="flex-1 max-w-[160px] px-4 py-3 bg-[#06C755] hover:bg-[#05b34c] text-white text-xs md:text-sm font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                 >
                   <MessageCircle size={18} />
                   <span className="hidden md:inline">加入 LINE 好友</span>
                   <span className="md:hidden">@LINE</span>
                 </a>
              </div>
           </div>

           {/* 2. MIDDLE SECTION: Features Grid */}
           <div className="guide-features grid grid-cols-1 md:grid-cols-2 gap-4">
              {features.map((feature, idx) => (
                <div key={idx} className={`rounded-2xl p-4 border-2 ${feature.color}`}>
                   <div className="flex items-center gap-2 mb-2 font-bold text-lg">
                      {feature.icon}
                      <span>{feature.title}</span>
                   </div>
                   {feature.content}
                </div>
              ))}
           </div>

           <div className="mt-2 text-center">
              <button 
                onClick={onClose}
                className={`px-8 py-2.5 ${themeColor === 'pink' ? 'bg-[#FF7BA8] hover:bg-[#ff6497] shadow-pink-200' : themeColor === 'sky' ? 'bg-sky-400 hover:bg-sky-500 shadow-sky-200' : 'bg-night-pink-primary hover:bg-night-pink-secondary shadow-stone-300'} text-white rounded-xl font-bold shadow-lg transition-all active:scale-95`}
              >
                我知道了，開始看房！
              </button>
           </div>
        </div>

      </div>
    </div>
  );
};

export default GuideModal;
