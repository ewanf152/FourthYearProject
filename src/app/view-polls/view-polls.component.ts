import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service'; 

interface Poll {
  id: number;
  title: string;
  createdByName: string;
  userID: string;
  openDate: string;
  closeDate: string;
  startTime: string;
  closeTime: string;
  createdOn: string;
  closesOn: string;
  assignedClasses: number[]; 
  AllYears: Boolean; 
  fullOpenDateTime: Date;
  fullCloseDateTime: Date;
}


@Component({
  selector: 'app-view-polls',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './view-polls.component.html',
  styleUrl: './view-polls.component.css'
})
export class ViewPollsComponent implements OnInit {
  polls: Poll[] = [];
  currentUserId: string | null = null;
  userName: string = '';
  userRole: string = ''; 
  currentDate: Date = new Date();

  constructor(
    private router: Router, 
    private http: HttpClient, 
    private authService: AuthService 
  ) {}

  ngOnInit() {
  
    //  Get the logged-in user's details
    this.authService.getCurrentUser().subscribe(
      (user: { userID: string; name: string; role: string }) => {
        if (user && user.userID) {
          this.currentUserId = user.userID;
          this.userName = user.name || "User"; 
          this.userRole = user.role; 
          this.fetchPolls();
        } else {
          console.warn("⚠️ No user ID found from auth service.");
        }
      },
      (error) => {
        console.error(" Error fetching user:", error);
      }
    );
  }

  createPoll() {
    if (this.userRole !== "Lecturer" && this.userRole !== "StudentRep") {
      console.warn(" Access Denied: Students cannot create polls.");
      return; 
    }
    this.router.navigate(['/poll-creation']);
  }

  canCreatePoll(): boolean {
    return this.userRole !== "Student"; 
  }
  

  fetchPolls() {
    this.authService.getCurrentUser().subscribe(
      (user: { userID: string; name: string }) => {
        if (user && user.userID) {
          const userID = user.userID;
          this.currentUserId = userID;
  
          this.http.get<any[]>('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/getPolls')
            .subscribe(
              (pollsData) => {
                this.http.get<string[]>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/user-classes/${userID}`)
                  .subscribe(
                    (userClassesRaw) => {
                      const userClasses = userClassesRaw.map(Number);
                      const now = new Date();
  
                      console.log('Raw poll data:', pollsData);

                      const mappedPolls: Poll[] = pollsData.map(poll => {
                        const [openYear, openMonth, openDay] = poll.OpenDate.split('-').map(Number);
                        const [openHour, openMinute] = poll.StartTime.split(':').map(Number);
                        
                        const [closeYear, closeMonth, closeDay] = poll.CloseDate.split('-').map(Number);
                        const [closeHour, closeMinute] = poll.CloseTime.split(':').map(Number);
                        
                        const fullOpenDateTime = new Date(openYear, openMonth - 1, openDay, openHour, openMinute);
                        const fullCloseDateTime = new Date(closeYear, closeMonth - 1, closeDay, closeHour, closeMinute);
                        
                        return {
                          id: poll.PollID,
                          title: poll.Title,
                          createdByName: poll.CreatedByName,
                          userID: poll.UserID,
                          openDate: poll.OpenDate,
                          closeDate: poll.CloseDate,
                          startTime: poll.StartTime,
                          closeTime: poll.CloseTime,
                          createdOn: poll.OpenDate,
                          closesOn: poll.CloseDate,
                          assignedClasses: poll.AssignedClasses
                            ? poll.AssignedClasses.split(',').map(Number)
                            : [],
                          AllYears: poll.AllYears === 1,
                          fullOpenDateTime,
                          fullCloseDateTime
                        };
                      });

                      
                      const twoMonthsAgo = new Date();
                      twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
  
                      this.polls = mappedPolls.filter(poll => {
                        const pollStartDate = new Date(poll.openDate);
                        const pollEndDate = new Date(poll.closeDate);
                        return (
                          (poll.userID === this.currentUserId ||
                            (pollStartDate <= now &&
                              (poll.AllYears ||
                                poll.assignedClasses.some(classId => userClasses.includes(classId)))))
                          && pollEndDate > twoMonthsAgo
                        );
                      });

                      this.polls.sort((a, b) => {
                        const now = new Date();
                      
                        // Assign numeric status: 0 = Upcoming, 1 = Active, 2 = Closed
                        const getStatus = (poll: Poll) => {
                          if (this.isPollUpcoming(poll)) return 0;
                          if (this.isPollActive(poll)) return 1;
                          return 2;
                        };
                      
                        const statusA = getStatus(a);
                        const statusB = getStatus(b);
                      
                        // Sort by status first (Upcoming → Active → Closed)
                        if (statusA !== statusB) return statusA - statusB;
                      
                        // Within the same status group, sort by open date ascending
                        return a.fullOpenDateTime.getTime() - b.fullOpenDateTime.getTime();
                      });
                      
  
                    },
                    (error) => console.error(" Error fetching user's classes:", error)
                  );
              },
              (error) => console.error(' Error fetching polls:', error)
            );
        } else {
          console.warn("⚠️ No user ID found.");
        }
      },
      (error) => console.error(" Error fetching user:", error)
    );
  }
  
  isPollActive(poll: Poll): boolean {
    const now = new Date();
  
    try {
      const isActive = now >= poll.fullOpenDateTime && now <= poll.fullCloseDateTime;
      return isActive;
    } catch (error) {
      console.error('Error in isPollActive:', error);
      return false;
    }
  }
  
  
  isPollUpcoming(poll: Poll): boolean {
    const now = new Date();
    return now < poll.fullOpenDateTime;
  }
  
  

  canEditPoll(poll: Poll): boolean {
    if (!this.currentUserId) {
      console.warn("⚠️ No user ID available yet. Skipping edit check.");
      return false; 
    }
  
    return this.currentUserId === poll.userID && this.isPollActive(poll);
  }
  

  vote(pollId: number) {
    this.router.navigate([`/vote`, pollId]); 
  }
  

  results(pollId: number) {
    this.router.navigate([`/results/${pollId}`]);
  }

  amendPoll(pollId: number) {
    this.router.navigate([`/amend/${pollId}`]);
  }


  canDeletePoll(poll: Poll): boolean {
    return this.userRole === 'Lecturer' || this.currentUserId === poll.userID; 
  }
  

deletePoll(pollId: number) {
  if (!confirm("Are you sure you want to delete this poll? This action cannot be undone.")) {
    return; 
  }

  this.http.delete(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/polls/${pollId}`)
    .subscribe(
      () => {
        this.polls = this.polls.filter(poll => poll.id !== pollId); 
      },
      error => {
        console.error(" Error deleting poll:", error);
      }
    );
}


logout() {
  this.http.get('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/auth/logout')
    .subscribe(() => {
      localStorage.clear();
      sessionStorage.clear();

      // Redirect to Microsoft logout endpoint
      window.location.href = "https://login.microsoftonline.com/631e0763-1533-47eb-a5cd-0457bee5944e/oauth2/v2.0/logout?post_logout_redirect_uri=https://devweb2024.cis.strath.ac.uk/~rgb21167/dist/voting-and-polling/browser/login";
    }, error => {
      console.error(" Error logging out:", error);
    });
}

}
