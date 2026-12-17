import { ResolveFn } from '@angular/router';

// Одноимённый матричный параметр может подменить chatId в route.params.
export const chatIdResolver: ResolveFn<string> = (route) => route.url[0].path;
