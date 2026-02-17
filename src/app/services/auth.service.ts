import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private backendUrl = 'https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs';

  constructor(private http: HttpClient) {}

  login() {
    sessionStorage.setItem("loginAttempted", "true"); 
    window.location.href = `${this.backendUrl}/auth/login`;
  }

  async isAuthenticated(): Promise<boolean> {
    try {
      const response: any = await this.http.get(`${this.backendUrl}/auth/status`, { withCredentials: true }).toPromise();

      if (response && typeof response === 'object' && 'authenticated' in response) {

        if (!response.authenticated) {
          if (!sessionStorage.getItem("loginAttempted")) {
            this.login();
          } else {
          }
        }

        return response.authenticated;
      } else {
        console.error(" Invalid response format. Not redirecting.");
        return false;
      }
    } catch (error) {
      console.error(' Error checking authentication:', error);
      return false;
    }
  }

  logout() {
    sessionStorage.removeItem("loginAttempted");
    window.location.href = `${this.backendUrl}/auth/logout`;
  }

  getCurrentUser(): Observable<{ userID: string; name: string; role: string }> {
    return this.http.get<{ userID: string; name: string; role: string }>(
      `${this.backendUrl}/auth/me`, 
      { withCredentials: true }
    );
  }
  
  
}
