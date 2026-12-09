import React from 'react';
import {
  Cpu,
  Gamepad2,
  Laptop,
  Monitor,
  Printer,
  Smartphone,
  Tablet,
  Tv,
  Watch,
} from 'lucide-react';
import { EquipmentTypeItem } from '../types/workshop';

export function EquipmentIcon({
  icon,
  className = 'w-8 h-8',
}: {
  icon: EquipmentTypeItem['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'smartphone':
      return <Smartphone className={className} strokeWidth={1.6} />;
    case 'printer':
      return <Printer className={className} strokeWidth={1.6} />;
    case 'monitor':
      return <Monitor className={className} strokeWidth={1.6} />;
    case 'gamepad':
      return <Gamepad2 className={className} strokeWidth={1.6} />;
    case 'tv':
      return <Tv className={className} strokeWidth={1.6} />;
    case 'laptop':
      return <Laptop className={className} strokeWidth={1.6} />;
    case 'tablet':
      return <Tablet className={className} strokeWidth={1.6} />;
    case 'watch':
      return <Watch className={className} strokeWidth={1.6} />;
    case 'cpu':
    default:
      return <Cpu className={className} strokeWidth={1.6} />;
  }
}

export function WorkshopBrandLogo({
  name,
  subtitle,
  customLogoUrl,
}: {
  name: string;
  subtitle: string;
  customLogoUrl?: string;
}) {
  const logoSrc =
    customLogoUrl ||
    '/assets/aistudio/St_cu_7d7dc52f.jpg';

  return (
    <div
      className={`h-[62px] rounded-lg overflow-hidden shadow-sm shrink-0 select-none border flex items-center justify-center ${
        customLogoUrl
          ? 'w-[168px] border-slate-300/30 bg-white'
          : 'w-[136px] border-[#24446b] bg-[#1e1e1e]'
      }`}
    >
      <img
        src={logoSrc}
        alt={name || 'ServiTec Servicio Técnico'}
        referrerPolicy="no-referrer"
        className={
          customLogoUrl
            ? 'h-full w-full object-contain p-1 bg-white'
            : 'h-full w-full object-cover object-center scale-[1.12]'
        }
      />
    </div>
  );
}
