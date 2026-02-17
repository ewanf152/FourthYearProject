import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-poll-creation',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './poll-creation.component.html',
  styleUrls: ['./poll-creation.component.css']
})
export class PollCreationComponent implements OnInit {
  pollForm: FormGroup;
  pollSubmitted = false;
  successMessage = '';
  userName: string = '';
  classesByYear: { [key: string]: { ClassID: number, Class_name: string }[] } = {};
  availableYears: number[] = [];
  filteredClasses: { ClassID: number, Class_name: string }[] = [];

  //  Define missing properties
  allYearsSelected: boolean = false;
  selectedYears: Set<number> = new Set();
  selectedClasses: Set<number> = new Set();

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router,
    private authService: AuthService
  ) {
    this.pollForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required], 
      createdBy: [{ value: '', disabled: true }],
      startDate: ['', Validators.required],
      startTime: ['', Validators.required],
      endDate: ['', Validators.required],
      endTime: ['', Validators.required],
      displayType: ['', Validators.required],
      year: [[], Validators.required],  
      class: [[], Validators.required], 
      allYears: [false],
      optionArray: this.fb.array([], Validators.minLength(2)) 
    });
    
  }


  ngOnInit() {
    this.authService.getCurrentUser().subscribe(
      (user: { userID: string; name: string; role: string }) => {
        if (user) {
  
          //  Prevent students from accessing poll creation
          if (user.role === "Student") {
            console.warn(" Access Denied: Redirecting student...");
            this.router.navigate(['/polls']); 
            return;
          }
  
          //  Set user data in form
          this.pollForm.patchValue({ createdBy: user.name });
          this.pollForm.addControl('UserID', this.fb.control(user.userID, Validators.required));
        }
      },
      error => {
        console.error(" Error fetching user:", error);
      }
    );
  
    this.fetchClasses();
    this.addOption();
    this.addOption();
  }
  
  //  Fetch classes and available years from database
  fetchClasses(): void {
    this.http.get<any[]>('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/classes')
      .subscribe(
        (data) => {
          if (!data || data.length === 0) {
            console.error(" No class data returned from API.");
            return;
          }
          this.classesByYear = {};
          this.availableYears = [];
          data.forEach(classItem => {
            if (!this.classesByYear[classItem.Year]) {
              this.classesByYear[classItem.Year] = [];
              this.availableYears.push(classItem.Year);
            }
            this.classesByYear[classItem.Year].push({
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
  

  get optionArray() {
    return this.pollForm.get('optionArray') as FormArray;
  }

  createOption(): FormGroup {
    return this.fb.group({
      optionText: ['', Validators.required]
    });
  }

  addOption() {
    this.optionArray.push(this.createOption());
  }

  removeOption(index: number) {
    if (this.optionArray.length > 2) {
      this.optionArray.removeAt(index);
    } else {
      console.warn("A poll must have at least two options.");
    }
  }
  onYearChange(year: string | number, event: Event) {
    const inputElement = event.target as HTMLInputElement;
    if (!inputElement) return;
    const isChecked = inputElement.checked;
  
    if (year === "all") {
      if (isChecked) {
        //  Select all years and all classes
        this.allYearsSelected = true;
        this.selectedYears = new Set(this.availableYears);
        this.selectedClasses = new Set(
          this.availableYears.flatMap(y => this.classesByYear[y]?.map(c => c.ClassID) || [])
        );
      } else {
        //  Deselect everything
        this.allYearsSelected = false;
        this.selectedYears.clear();
        this.selectedClasses.clear();
      }
    } else {
      if (isChecked) {
        //  Selecting any year deselects "All Years"
        this.allYearsSelected = false;
        this.selectedYears.add(Number(year));
  
        //  Add all classes from the selected year
        const newClasses = this.classesByYear[year] || [];
        newClasses.forEach(classItem => this.selectedClasses.add(classItem.ClassID));
      } else {
        //  Removing a year also removes its classes
        this.selectedYears.delete(Number(year));
  
        const classesToRemove = this.classesByYear[year] || [];
        classesToRemove.forEach(classItem => this.selectedClasses.delete(classItem.ClassID));
  
        //  If any year is deselected, remove "All Years"
        this.allYearsSelected = false;
      }
    }
  
    //  If all years & classes are manually selected, enable "All Years"
    const totalClasses = this.availableYears.flatMap(y => this.classesByYear[y]?.map(c => c.ClassID) || []);
    if (this.selectedYears.size === this.availableYears.length && this.selectedClasses.size === totalClasses.length) {
      this.allYearsSelected = true;
    }
  
    //  Update class display order (Sort classes by Year)
    this.filteredClasses = Array.from(this.selectedYears)
      .sort((a, b) => a - b) 
      .flatMap(year => this.classesByYear[year] || []);
  
    this.updateForm();
  }
  
  
  updateForm() {
    this.pollForm.patchValue({
      allYears: this.allYearsSelected,
      year: Array.from(this.selectedYears),
      class: Array.from(this.selectedClasses)
    });
  
  }
  
  toggleClassSelection(classId: number, event: Event) {
    const inputElement = event.target as HTMLInputElement;
    if (!inputElement) return;
    const isChecked = inputElement.checked;
  
    if (isChecked) {
      this.selectedClasses.add(classId);
    } else {
      this.selectedClasses.delete(classId);
  
      //  If any class is deselected, remove "All Years"
      this.allYearsSelected = false;
    }
  
    //  If all classes are manually selected, enable "All Years"
    const totalClasses = this.availableYears.flatMap(y => this.classesByYear[y]?.map(c => c.ClassID) || []);
    if (this.selectedClasses.size === totalClasses.length) {
      this.allYearsSelected = true;
    }
  
    this.updateForm();
  }
  

  submitPoll() {
  
    if (this.pollForm.invalid) {
      this.pollForm.markAllAsTouched();
      return;
    }
  
    if (this.optionArray.length < 2) {
      return;
    }
  
    if (this.selectedYears.size === 0) {
      return;
    }
  
    if (!this.allYearsSelected && this.selectedClasses.size === 0) {
      return;
    }
  
    const pollData = {
      title: this.pollForm.get('title')?.value,
      description: this.pollForm.get('description')?.value,
      startDate: this.pollForm.get('startDate')?.value,
      startTime: this.pollForm.get('startTime')?.value,
      endDate: this.pollForm.get('endDate')?.value,
      endTime: this.pollForm.get('endTime')?.value,
      displayType: this.pollForm.get('displayType')?.value,
      optionArray: this.optionArray.value,
      UserID: this.pollForm.get('UserID')?.value, 
      AllYears: this.allYearsSelected, 
      class: this.allYearsSelected ? null : Array.from(this.selectedClasses) 
    };

  
    this.http.post('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/polls', pollData)
      .subscribe(
        response => {
          this.successMessage = 'Poll has been submitted successfully! re-routing...';
          this.pollSubmitted = true;
  
          setTimeout(() => {
            this.router.navigate(['/polls']);
          }, 3000);
        },
        error => {
          console.error(' Error creating poll:', error);
        }
      );
  }
  
  
  goBack() {
    this.router.navigate(['/polls']);
  }
}
