import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-onboarding-lecturer',
  standalone: true,
  templateUrl: './onboarding-lecturer.component.html',
  styleUrls: ['./onboarding-lecturer.component.css'],
  imports: [FormsModule, CommonModule]
})
export class OnboardingLecturerComponent implements OnInit {
  allClasses: { ClassID: number, Class_name: string }[] = [];
  selectedClasses: number[] = [];

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.fetchClasses();
  }

  /**  Fetch all available classes */
  fetchClasses(): void {
    this.http.get<any[]>('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/classes')
      .subscribe(
        (data) => {
          this.allClasses = data.map(classItem => ({
            ClassID: classItem.ClassID,
            Class_name: classItem.Class_name
          }));
        },
        (error) => {
          console.error(" Error fetching classes:", error);
        }
      );
  }

  /**  Toggles class selection */
  toggleClassSelection(classID: number, event: any) {
    if (event.target.checked) {
      this.selectedClasses.push(classID);
    } else {
      this.selectedClasses = this.selectedClasses.filter(id => id !== classID);
    }
  }

/**  Submits Lecturer Onboarding */
submitOnboarding() {
  if (this.selectedClasses.length === 0) {
      alert("Lecturers must select at least one class.");
      return;
  }

  const onboardingData = {
      role: "Lecturer", 
      yearGroup: 9,  //  year set 9 as no students year will be this value
      selectedClasses: this.selectedClasses
  };
 

  this.http.post('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/auth/onboarding', onboardingData, { 
      withCredentials: true
  }).subscribe({
      next: () => {
          alert("Onboarding completed successfully!");
          this.router.navigate(['/']);
      },
      error: (err) => {
          console.error(" Error submitting onboarding:", err);
          alert(err.error.message || "An error occurred during onboarding.");
      }
  });
}


}
