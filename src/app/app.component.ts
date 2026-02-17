import { Component, OnInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  title = 'VotingAndPolling';
  data: any[] = []; 

  constructor(private http: HttpClient, private router: Router, private authService: AuthService) {}

  async ngOnInit() {
    try {
      const isAuthenticated = await this.authService.isAuthenticated();
  
      if (isAuthenticated) {
        this.router.navigate(['/polls']);
      } else {
      }
  
      // Fetch initial public data
      this.fetchData();
    } catch (error) {
      console.error('Error initializing the app:', error);
    }
  }
  
  
  

  fetchData() {
    const backendUrl = 'https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/getPolls';
    this.http.get<any[]>(backendUrl).subscribe(
      (response) => {
        this.data = response;
      },
      (error) => {
        console.error(' Error fetching data:', error);
      }
    );
  }
}
