import type {ThemeColor} from '../App';
import { X } from 'lucide-react';
import './guideHeading.css';

type Props = {
  theme: ThemeColor;
  kind: 'life' | 'region' | 'manual';
  title: string;
  hint?: string;
  close: () => void;
};
export default function GuideHeading({kind,title,hint,close,theme}: Props) {

  return <div className={'guide-heading gh-'+kind}>

    <div className="gh-copy">
      <small lang="en">{{life:'NEIGHBORHOOD',region:'AREA INSIGHTS',manual:'GUIDEBOOK'}[kind]}</small>
      <h2 id={kind+'-title'}>{title}</h2>
      {hint && <p>{hint}</p>}
    </div>
    <div className="gh-scene" aria-hidden="true">
      <img src={(theme==="sky"?"/bing-":theme==="dark"?"/sun-":"/fen-")+kind+".png"} alt="" decoding="async"/>
    </div>
    <button type="button" aria-label="關閉" onClick={close}><X size={20}/></button>
  </div>;
}
