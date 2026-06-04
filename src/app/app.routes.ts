import { Routes } from '@angular/router';

export const routes: Routes = [
	{
		path: '',
		loadComponent: () => import('./features/arb-csv/arb-csv-page').then((m) => m.ArbCsvPageComponent),
	},
];
