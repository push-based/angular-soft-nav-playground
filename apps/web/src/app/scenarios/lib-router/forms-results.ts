import { Component, computed, input } from '@angular/core';

const APIS = [
  'AbstractControl', 'ControlValueAccessor', 'DefaultValueAccessor', 'FormArray', 'FormBuilder',
  'FormControl', 'FormControlName', 'FormGroup', 'FormGroupDirective', 'FormsModule', 'NgForm',
  'NgModel', 'NgModelGroup', 'RadioControlValueAccessor', 'ReactiveFormsModule',
  'SelectControlValueAccessor', 'Validators', 'statusChanges', 'valueChanges',
];

/** The results of F3 and F4's search boxes: forms APIs matching the query in the URL. */
@Component({
  selector: 'app-forms-results',
  template: `
    <p class="text-body-sm muted" data-testid="result-count">
      {{ results().length }} results for “{{ query() }}”
    </p>
    <ul class="results">
      @for (api of results(); track api) {
        <li class="pb-card-body"><code>{{ api }}</code></li>
      }
    </ul>
  `,
  styles: `
    .muted {
      color: var(--color-text-muted);
    }
    .results {
      columns: 3 12rem;
      margin: 0;
      padding-left: var(--space-5);
    }
  `,
})
export class FormsResults {
  /** The query as the URL has it. */
  readonly query = input.required<string>();
  protected readonly results = computed(() =>
    APIS.filter((api) => api.toLowerCase().includes(this.query().toLowerCase())),
  );
}
