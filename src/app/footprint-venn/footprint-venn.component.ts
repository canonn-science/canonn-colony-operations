import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { BgsRow } from '../canonn-bgs.service';
import { prefGroup } from '../data/atlas-stats';
import {
  VENN_CANONN_X,
  VENN_CDSR_X,
  VENN_CENTRE_Y,
  VENN_HEIGHT,
  VENN_RADIUS,
  VENN_WIDTH,
  VennDot,
  VennRegion,
  layoutVenn,
} from '../data/footprint-venn';

type VennScope = 'preferred' | 'all';

interface Hover {
  dot: VennDot;
  /** Viewport position of the pointer. */
  x: number;
  y: number;
}

/** Venn diagram of Canonn / CDSR presence, one dot per system, on the Factions tab's footprint plate. */
@Component({
  selector: 'app-footprint-venn',
  imports: [DecimalPipe],
  templateUrl: './footprint-venn.component.html',
  styleUrl: './footprint-venn.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FootprintVennComponent {
  readonly rows = input.required<readonly BgsRow[]>();

  protected readonly width = VENN_WIDTH;
  protected readonly height = VENN_HEIGHT;
  protected readonly radius = VENN_RADIUS;
  protected readonly canonnX = VENN_CANONN_X;
  protected readonly cdsrX = VENN_CDSR_X;
  protected readonly centreY = VENN_CENTRE_Y;

  protected readonly scope = signal<VennScope>('all');
  protected readonly hover = signal<Hover | null>(null);

  /** "Canonn preferred" means a recorded preference for either Canonn or CDSR. */
  protected readonly layout = computed(() =>
    layoutVenn(this.scope() === 'all' ? this.rows() : this.rows().filter(r => ['C', 'D'].includes(prefGroup(r)))),
  );

  protected readonly regionLabel: Record<VennRegion, string> = {
    canonn: 'Canonn only',
    both: 'Both present',
    cdsr: 'CDSR only',
  };
  protected readonly regions: readonly VennRegion[] = ['canonn', 'both', 'cdsr'];

  protected setScope(scope: VennScope): void {
    this.scope.set(scope);
    this.hover.set(null);
  }

  /** Picks the dot nearest the pointer, so small dots don't need pinpoint aim. */
  protected onPointer(event: PointerEvent): void {
    const box = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * VENN_WIDTH;
    const y = ((event.clientY - box.top) / box.height) * VENN_HEIGHT;
    let nearest: VennDot | null = null;
    let best = 12;
    for (const dot of this.layout().dots) {
      const distance = Math.hypot(dot.x - x, dot.y - y);
      if (distance < best) {
        best = distance;
        nearest = dot;
      }
    }
    this.hover.set(nearest && { dot: nearest, x: event.clientX, y: event.clientY });
  }

  protected clearHover(): void {
    this.hover.set(null);
  }

  /** The tooltip opens towards the middle of the window so it is never cut off. */
  protected tipTransform(hover: Hover): string {
    const x = hover.x > window.innerWidth / 2 ? 'calc(-100% - 14px)' : '14px';
    const y = hover.y > window.innerHeight / 2 ? 'calc(-100% - 14px)' : '14px';
    return `translate(${x}, ${y})`;
  }

  protected architect(row: BgsRow): string {
    return row.notAColony ? 'Not a colony' : (row.architect ?? 'Not recorded');
  }
}
