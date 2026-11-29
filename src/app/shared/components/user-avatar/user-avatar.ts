import { Component, input } from '@angular/core';

@Component({
  selector: 'app-user-avatar',
  standalone: true,
  templateUrl: './user-avatar.html',
  styleUrl: './user-avatar.css',
})
export class UserAvatar {
  readonly foto = input<string | null>(null);
  readonly initials = input<string>('US');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly showStatus = input<boolean>(false);
}