import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';

export interface TimelineStep {
  label: string;
  /** When the step happened (done steps). */
  date?: string | null;
  /** Extra line under the label, e.g. a tracking number. */
  note?: string | null;
  state: 'done' | 'current' | 'upcoming' | 'failed';
}

/**
 * Horizontal (desktop) / vertical (mobile) progress tracker, like the order tracking bars on
 * Flipkart / Amazon. The connector fills up to the current step.
 */
@Component({
  selector: 'app-status-timeline',
  imports: [DatePipe],
  templateUrl: './status-timeline.html',
  styleUrl: './status-timeline.scss',
})
export class StatusTimeline {
  steps = input.required<TimelineStep[]>();
}
