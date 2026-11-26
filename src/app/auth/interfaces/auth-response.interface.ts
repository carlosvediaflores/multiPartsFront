
import { User } from './user.interface';

export interface AuthResponse {
  user: User;
  access_token: string;
  token_type: string;
}

export interface CheckTokenResponse {
  user: User;
}