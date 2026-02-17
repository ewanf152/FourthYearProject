import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { AuthService } from '../services/auth.service';
import * as CryptoJS from 'crypto-js';

@Component({
  selector: 'app-vote-poll',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vote-poll.component.html',
  styleUrls: ['./vote-poll.component.css']
})

export class VotePollComponent implements OnInit {
  pollId!: number;
  pollQuestion: string = '';
  pollDescription: string = '';
  options: any[] = [];
  voteSubmitted = false;
  isLoading = true;
  errorMessage: string = '';
  selectedOptionId: number | null = null;
  anonymousToken!: string;
  userID!: string | null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private authService: AuthService
  ) {}
  
  ngOnInit(): void {
    this.pollId = Number(this.route.snapshot.paramMap.get('pollId'));

    if (!this.pollId) {
      console.error(" Poll ID is missing in the URL!");
      this.errorMessage = "Poll not found.";
      this.isLoading = false;
      return;
    }

    this.authService.getCurrentUser().subscribe(
      (user: { userID: string }) => {
        if (user && user.userID) {
          this.userID = user.userID;

          this.anonymousToken = this.generateAnonymousToken(this.pollId.toString());
          this.checkIfUserVoted();
          this.fetchPollData();
        } else {
          console.warn("⚠️ No user ID found from auth service.");
          this.errorMessage = "Authentication error. Please log in.";
          this.isLoading = false;
        }
      },
      (error) => {
        console.error(" Error fetching user:", error);
        this.errorMessage = "Failed to retrieve user details.";
        this.isLoading = false;
      }
    );
  }

  generateAnonymousToken(pollID: string): string {
    if (!this.userID) {
      console.error(" No UserID found. User must be logged in!");
      throw new Error("UserID is required to generate a token.");
    }

    // Create a unique identifier for the user and poll
    const rawToken = `${this.userID}-${pollID}`;

    // Hash the token using SHA-256
    const hashedToken = CryptoJS.SHA256(rawToken).toString();

    return hashedToken;
  }

  fetchPollData(): void {

    this.http.get<any>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/poll/${this.pollId}`)
      .subscribe(
        (poll) => {
          this.pollQuestion = poll.Title;
          this.pollDescription = poll.Description;

          this.http.get<any[]>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/getPollOptions/${this.pollId}`)
            .subscribe(
              (options) => {

                if (!options || options.length === 0) {
                  console.warn("⚠️ No poll options found. Displaying warning.");
                  this.errorMessage = "No poll options available.";
                  return;
                }

                this.options = [...options];
                this.isLoading = false;
              },
              (error) => {
                console.error(' Error fetching poll options:', error);
                this.errorMessage = "Failed to load poll options.";
                this.isLoading = false;
              }
            );
        },
        (error) => {
          console.error(' Error fetching poll:', error);
          this.errorMessage = "Poll not found.";
          this.isLoading = false;
        }
      );
  }

  checkIfUserVoted(): void {
    if (!this.userID) {
      console.warn("⚠️ UserID missing. Cannot check vote status.");
      return;
    }

    this.http.get(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/hasVoted/${this.pollId}/${this.userID}`)
      .subscribe(
        (response: any) => {
          if (response.hasVoted) {
            this.voteSubmitted = true;
          }
        },
        (error) => {
          console.error(" Error checking vote status:", error);
        }
      );
  }

  handleSubmit(event: Event): void {
    event.preventDefault(); 

    if (!this.selectedOptionId) {
      this.errorMessage = "Please select an option before submitting.";
      return;
    }

    if (!this.userID) {
        console.error(" Error: userID is missing. Cannot submit vote.");
        this.errorMessage = "You must be logged in to vote.";
        return;
    }

    // Generates a unique hashed token for this user and poll
    const anonymousToken = this.generateAnonymousToken(this.pollId.toString());

    // Include userID in voteData
    const voteData = {
      pollId: this.pollId,
      optionId: this.selectedOptionId,
      anonymousToken: anonymousToken,
      userID: this.userID 
    };

    this.http.post('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/vote', voteData)
      .subscribe(
        (response) => {
          this.voteSubmitted = true;
        },
        (error) => {
          console.error(" Error submitting vote:", error);
          if (error.status === 403) {
            this.errorMessage = "You have already voted in this poll!";
          } else if (error.status === 400) {
            this.errorMessage = "Invalid vote submission. Please try again.";
          } else {
            this.errorMessage = "An error occurred while submitting your vote.";
          }
        }
      );
}


  goBack(): void {
    this.router.navigate(['/polls']);
  }
}