import { useState } from 'react';
import { Box, Plus } from 'lucide-react';
import { CATALOG_LIST, createComponent } from '../circuit/catalog';
import type { ComponentCategory, ComponentKind } from '../circuit/types';
import { InstrumentGraphic } from './Instrument';

const categories: Array<'全部' | ComponentCategory> = ['全部', '电源', '基础器材', '测量仪表'];

interface PaletteProps {
  onAdd: (kind: ComponentKind) => void;
}

export default function Palette({ onAdd }: PaletteProps) {
  const [category, setCategory] = useState<(typeof categories)[number]>('全部');
  const items = CATALOG_LIST.filter((item) => category === '全部' || item.category === category);

  return (
    <aside className="palette-panel">
      <div className="panel-heading">
        <div><Box size={17} /><h2>电学器材</h2></div>
        <span>{CATALOG_LIST.length} 件</span>
      </div>
      <div className="category-tabs" aria-label="器材分类">
        {categories.map((item) => (
          <button key={item} type="button" className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>
            {item === '基础器材' ? '基础' : item === '测量仪表' ? '仪表' : item}
          </button>
        ))}
      </div>
      <div className="palette-grid">
        {items.map((item) => {
          const preview = createComponent(item.kind, 0, 0, `preview-${item.kind}`);
          return (
            <button
              key={item.kind}
              type="button"
              className="palette-card"
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData('application/nova-component', item.kind);
                event.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => onAdd(item.kind)}
              title={`${item.description}，点击或拖入实验台`}
            >
              <span className="palette-add"><Plus size={12} /></span>
              <span className={`palette-preview preview-${item.kind}`}>
                <InstrumentGraphic component={preview} preview />
              </span>
              <span className="palette-name">{item.name}</span>
              <span className="palette-category">{item.category}</span>
            </button>
          );
        })}
      </div>
      <div className="palette-tip">
        <span className="tip-icon">+</span>
        <p><strong>添加实验器材</strong><br />拖拽到实验台，或直接点击</p>
      </div>
    </aside>
  );
}
