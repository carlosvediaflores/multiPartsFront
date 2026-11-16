import { Component } from '@angular/core';

@Component({
  selector: 'app-home-page',
  imports: [],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
   stats = [
    {
      title: 'Total clientes',
      value: '1.284',
      percentage: '+12.5%',
      description: 'Respecto al mes anterior'
    },
    {
      title: 'Oportunidades',
      value: '428',
      percentage: '+8.2%',
      description: 'Oportunidades registradas'
    },
    {
      title: 'Ventas del mes',
      value: 'Bs. 45.800',
      percentage: '+15.3%',
      description: 'Respecto al mes anterior'
    },
    {
      title: 'Tareas pendientes',
      value: '24',
      percentage: '-4.5%',
      description: 'Tareas por completar'
    }
  ];

}
