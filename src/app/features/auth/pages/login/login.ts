import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { AuthActions } from '../../../../core/store/auth/auth.actions';
import { selectAuthError, selectAuthLoading } from '../../../../core/store/auth/auth.reducer';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);

  email = '';
  password = '';

  loading = this.store.selectSignal(selectAuthLoading);
  errorMessage = this.store.selectSignal(selectAuthError);

  ngOnInit(): void {
    this.store.dispatch(AuthActions.clearError());
  }

  submit(form: NgForm): void {
    if (form.invalid) {
      Object.values(form.controls).forEach((control) => control.markAsTouched());
      return;
    }

    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/products';

    this.store.dispatch(
      AuthActions.login({ request: { email: this.email, password: this.password }, returnUrl })
    );
  }
}
