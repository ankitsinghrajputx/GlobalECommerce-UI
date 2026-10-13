import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { AuthActions } from '../../../../core/store/auth/auth.actions';
import { selectAuthError, selectAuthLoading } from '../../../../core/store/auth/auth.reducer';

@Component({
  selector: 'app-register',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register implements OnInit {
  private store = inject(Store);

  fullName = '';
  email = '';
  password = '';
  confirmPassword = '';

  loading = this.store.selectSignal(selectAuthLoading);

  /** Client-side validation error; server errors come from the store. */
  private validationError = signal<string | null>(null);
  private serverError = this.store.selectSignal(selectAuthError);
  errorMessage = computed(() => this.validationError() || this.serverError());

  ngOnInit(): void {
    this.store.dispatch(AuthActions.clearError());
  }

  submit(form: NgForm): void {
    if (form.invalid) {
      Object.values(form.controls).forEach((control) => control.markAsTouched());
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.validationError.set('Passwords do not match.');
      return;
    }

    this.validationError.set(null);

    this.store.dispatch(
      AuthActions.register({
        request: { fullName: this.fullName, email: this.email, password: this.password },
      })
    );
  }
}
