import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-onboarding-student',
  standalone: true,
  templateUrl: './onboarding-student.component.html',
  styleUrls: ['./onboarding-student.component.css'],
  imports: [FormsModule, CommonModule]
})
export class OnboardingStudentComponent implements OnInit {
  yearGroup!: number;
  availableYears: number[] = [];
  classesByYear: { [key: number]: { ClassID: number, Class_name: string }[] } = {};
  filteredClasses: { ClassID: number, Class_name: string }[] = [];
  selectedClasses: number[] = [];

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.fetchClasses();
  }

  /**  Fetches available years & classes */
  fetchClasses(): void {
    this.http.get<any[]>('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/classes')
      .subscribe(
        (data) => {
          this.classesByYear = {}; 
          this.availableYears = [];

          data.forEach(classItem => {
            const yearNumber = Number(classItem.Year);
            if (!this.classesByYear[yearNumber]) {
              this.classesByYear[yearNumber] = [];
              this.availableYears.push(yearNumber);
            }
            this.classesByYear[yearNumber].push({
              ClassID: classItem.ClassID,
              Class_name: classItem.Class_name
            });
          });

          this.availableYears.sort((a, b) => a - b);
        },
        (error) => {
          console.error(" Error fetching classes:", error);
        }
      );
  }

  /**  Updates the selected year */
  onYearChange(event: any) {
    this.yearGroup = Number(event.target.value);
    this.filteredClasses = this.classesByYear[this.yearGroup] || [];
    this.selectedClasses = [];
  }

  /**  Selects/deselects a class */
  toggleClassSelection(classID: number, event: any) {
    if (event.target.checked) {
      this.selectedClasses.push(classID);
    } else {
      this.selectedClasses = this.selectedClasses.filter(id => id !== classID);
    }
  }

  /**  Submits Student Onboarding */
  submitOnboarding() {
    if (!this.yearGroup || this.selectedClasses.length === 0) {
        alert("Please select your year group and at least one class.");
        return;
    }

    const onboardingData = {
        role: "Student",
        yearGroup: this.yearGroup,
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
            alert(err.error.message || "An error occurred during onboarding.");
        }
    });

  }

}
