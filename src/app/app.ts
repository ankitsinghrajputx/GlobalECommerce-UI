import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { Navbar } from './shared/components/navbar/navbar';
import { selectIsAuthenticated } from './core/store/auth/auth.reducer';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  isAuthenticated = inject(Store).selectSignal(selectIsAuthenticated);
}
