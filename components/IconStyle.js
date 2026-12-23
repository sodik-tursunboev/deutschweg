'use client';
import { IconContext } from '@phosphor-icons/react';

const style = { weight: 'bold' };
export default function IconStyle({ children }) {
  return <IconContext.Provider value={style}>{children}</IconContext.Provider>;
}
