import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { SoftNavPanel } from './soft-nav/soft-nav-panel';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet, SoftNavPanel],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
