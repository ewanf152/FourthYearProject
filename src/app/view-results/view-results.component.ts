import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables); 

@Component({
  selector: 'app-view-results',
  standalone: true,
  imports: [CommonModule], 
  templateUrl: './view-results.component.html',
  styleUrls: ['./view-results.component.css']
})
export class ViewResultsComponent implements OnInit {
  pollId!: number;
  pollTitle: string = '';
  pollDescription: string = '';
  resultsType: string = '';
  options: any[] = [];
  chart: any;
  
  @ViewChild('resultsChart') resultsChart!: ElementRef; 

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.pollId = Number(this.route.snapshot.paramMap.get('pollId'));

    if (!this.pollId) {
      console.error(" Poll ID is missing in the URL!");
      return;
    }

    this.fetchPollData();
  }

  // Fetch poll details to get poll title and resultsType
  fetchPollData(): void {
    this.http.get<any>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/poll/${this.pollId}`)
      .subscribe(
        (poll) => {
          this.pollTitle = poll.Title;
          this.pollDescription = poll.Description;
          this.resultsType = poll.ResultsType;
          this.fetchPollOptions();
        },
        (error) => {
          console.error(' Error fetching poll:', error);
        }
      );
  }

  // Fetch poll options with vote counts
  fetchPollOptions(): void {
    this.http.get<any[]>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/getPollOptions/${this.pollId}`)
      .subscribe(
        (options) => {
          this.options = options.sort((a, b) => b.VoteCount - a.VoteCount); 
          this.displayResults();
        },
        (error) => {
          console.error(' Error fetching poll options:', error);
        }
      );
}


  //  Decide how to display results based on resultsType
  displayResults(): void {
    if (this.resultsType === 'top1') {
        this.options = [this.options[0]]; 
    } else if (this.resultsType === 'top2') {
        this.options = this.options.slice(0, 2); 
    } else if (this.resultsType === 'barChart') {
        setTimeout(() => this.renderBarChart(), 100); 
    }
  }

  //  Render Bar Chart
  renderBarChart(): void {
    if (!this.resultsChart || !this.resultsChart.nativeElement) {
        console.error(" Chart element not found.");
        return;
    }

    if (this.chart) {
        this.chart.destroy(); 
    }

    const ctx = this.resultsChart.nativeElement.getContext('2d');
    this.chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: this.options.map(option => option.OptionText),
            datasets: [{
                label: 'Votes',
                data: this.options.map(option => option.VoteCount),
                backgroundColor: ['blue', '#00BCD4', '#26A69A', '#4CAF50'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false, 
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}


  goBack(): void {
    this.router.navigate(['/polls']);
  }
}
