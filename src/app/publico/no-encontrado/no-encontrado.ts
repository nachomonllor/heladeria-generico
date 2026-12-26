import { TrPipe } from '../../idiomas/tr.pipe';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Página para direcciones que no existen. */
@Component({
  selector: 'app-no-encontrado',
  imports: [TrPipe, RouterLink],
  templateUrl: './no-encontrado.html',
  styleUrl: './no-encontrado.scss',
})
export class NoEncontrado {}
