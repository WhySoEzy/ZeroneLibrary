/** @jsxImportSource react */
import { embeddedSvg } from './EmbeddedSvg';
export const countryFlags=[
  {value:'vn',label:'Vietnam',src:'/assets/flags/vn.svg'},
  {value:'us',label:'United States',src:'/assets/flags/us.svg'},
  {value:'gb',label:'United Kingdom',src:'/assets/flags/gb.svg'},
  {value:'jp',label:'Japan',src:'/assets/flags/jp.svg'},
  {value:'kr',label:'South Korea',src:'/assets/flags/kr.svg'},
] as const;
export function CountryFlag({country='vn'}:{country?:string}){
  const flag=countryFlags.find(flag=>flag.value===country)||countryFlags[0];
  return <img data-combo-flag src={embeddedSvg(flag.src)} alt={flag.label} width={24} height={16} style={{display:'block',flexShrink:0,objectFit:'cover',borderRadius:2}}/>;
}
