import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
 
interface ClassItem {
    ClassID: number;
    Class_name: string;
    Year: number;
    selected?: boolean; 
    }

@Component({
  selector: 'app-amend-poll',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './amend-poll.component.html',
  styleUrls: ['./amend-poll.component.css']
})
export class AmendPollComponent implements OnInit {
  pollId: number | null = null;
  pollForm: FormGroup;
  originalPollData: any = {};
  pollSubmitted = false;
  successMessage = 'Poll has been updated! re-routing...';

 
  
  classesByYear: { [key: string]: ClassItem[] } = {};
  availableYears: number[] = [];
  filteredClasses: ClassItem[] = [];
  selectedYear: string = "";

  allYearsSelected: boolean = false; 
  selectedYears: Set<number> = new Set(); 
  selectedClasses: Set<number> = new Set(); 



  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private fb: FormBuilder
  ) {
    this.pollForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      startDate: ['', Validators.required],
      startTime: ['', Validators.required],
      endDate: ['', Validators.required],
      endTime: ['', Validators.required],
      year: ['all', Validators.required],
      class: [[], this.classSelectionValidator()],
      displayType: ['', Validators.required],
      optionArray: this.fb.array([])
    });
  }

  ngOnInit() {
    this.pollId = Number(this.route.snapshot.paramMap.get('pollId'));

    if (this.pollId) {
      this.fetchClasses().then(() => {
        this.loadPollData();
      });
    }

    this.allYearsSelected = false;
}


  get optionArray() {
    return this.pollForm.get('optionArray') as FormArray;
  }

  async fetchClasses(): Promise<void> {
    return new Promise((resolve) => {
      this.http.get<ClassItem[]>('https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/classes')
        .subscribe(
          (data) => {
            if (!data || data.length === 0) {
              resolve();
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
                Class_name: classItem.Class_name,
                Year: classItem.Year, 
                selected: false 
              });
            });
  
            this.availableYears.sort((a, b) => a - b);
            resolve();
          },
          (error) => {
            console.error(" Error fetching classes:", error);
            resolve();
          }
        );
    });
  }

  loadPollData() {
    if (!this.pollId) return;
  
    this.http.get<any>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/poll/${this.pollId}`)
      .subscribe(
        (data) => {
      
          if (!data || Object.keys(data).length === 0) {
            console.error(' No valid poll data received.');
            return;
          }
  
          this.originalPollData = data;
  
          setTimeout(() => {
     
            this.pollForm.patchValue({
                title: data.Title || '',
                description: data.Description || '',
                startDate: data.OpenDate || '',
                startTime: data.StartTime || '',
                endDate: data.CloseDate || '',
                endTime: data.CloseTime || '',
                displayType: data.ResultsType || ''
            });
  
            
            //  If "AllYears" is true, preselect everything
            this.allYearsSelected = data.AllYears; 
          
            //  Load selected classes
            this.loadSelectedClasses();
  
            //  Load poll options
            this.loadPollOptions(); 
  
          }, 0);
        },
        (error) => {
          console.error('Error fetching poll data:', error);
        }
      );
  }
  
  classSelectionValidator() {
    return (formControl: any) => {
      //  If there are already selected classes, skip validation
      if (this.selectedClasses.size > 0) {
        return null; 
      }
  
      // If no classes are selected, show error
      return { required: true };
    };
  }
  
  


  loadSelectedClasses() {
    if (!this.pollId) return;
  
    this.http.get<any[]>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/getPollClasses/${this.pollId}`)
      .subscribe(
        (classList) => {
  
          //  Extract unique ClassIDs
          this.selectedClasses = new Set(classList.map(classItem => classItem.ClassID));
  
          //  If AllYears is selected, preselect all years & classes
          if (this.allYearsSelected) {
            this.selectedYears = new Set(this.availableYears);
            this.selectedClasses = new Set(
              this.availableYears.flatMap(y => this.classesByYear[y]?.map(c => c.ClassID) || [])
            );
          } else {
            //  Extract corresponding years for selected classes
            const selectedYearsArray = classList.map(classItem => {
              // Find the year from the full classes list
              const foundClass = Object.values(this.classesByYear)
                .flat()
                .find(c => c.ClassID === classItem.ClassID);
              return foundClass ? foundClass.Year : null;
            }).filter(year => year !== null);
  
            //  Convert to Set to remove duplicates
            this.selectedYears = new Set(selectedYearsArray.filter((year): year is number => year !== null));
          }
  
          //  Auto-populate the filtered classes based on the selected years
          this.filteredClasses = Array.from(this.selectedYears)
            .sort((a, b) => a - b) // Sort years in ascending order
            .flatMap(year => this.classesByYear[year] || []);
  
          //  If there are existing selected classes, remove "required" validation for `class`
          if (this.selectedClasses.size > 0) {
            this.pollForm.get('class')?.clearValidators(); 
            this.pollForm.get('class')?.updateValueAndValidity();
          }
        },
        (error) => {
          console.error(" Error fetching selected poll classes:", error);
        }
      );
  }
  
  
  
  loadPollOptions() {
    
    if (!this.pollId) {
      console.error(" No pollId provided, options cannot be loaded.");
      return;
    }
  
    this.http.get<any[]>(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/getPollOptions/${this.pollId}`)
      .subscribe(
        (options) => { 
  
          if (!options || !Array.isArray(options)) {
            console.error(' Invalid options format received:', options);
            return;
          }
  
          this.optionArray.clear();
  
          if (options.length === 0) {
            console.warn('⚠️ No options received. Adding default empty options.');
            this.addOption();
            this.addOption();
          } else {
            options.forEach((option) => {
              this.optionArray.push(
                this.fb.group({ optionText: [option.OptionText || '', Validators.required] })
              );
            });
          }
  

        },
        (error) => {
          console.error(' Error fetching poll options:', error);
        }
      );
  }
  
  


  addOption() {
    this.optionArray.push(this.fb.group({ optionText: ['', Validators.required] }));
  }

  removeOption(index: number) {
    if (this.optionArray.length > 2) {
      this.optionArray.removeAt(index);
    }
  }

  updatePoll() {
    if (!this.pollId) return;
  
    if (this.pollForm.invalid) {
      this.pollForm.markAllAsTouched();
      return;
    }
  
    if (this.optionArray.length < 2) {
      return;
    }
  
    //  Only enforce class selection if no classes exist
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
      AllYears: this.allYearsSelected,
      class: this.allYearsSelected ? [] : Array.from(this.selectedClasses)
    };
  
  
    this.http.put(`https://devweb2024.cis.strath.ac.uk/rgb21167-nodejs/api/poll/${this.pollId}`, pollData)
      .subscribe(
        response => {
          this.successMessage = 'Poll has been updated successfully!';
          this.pollSubmitted = true;
  
          setTimeout(() => {
            this.router.navigate(['/polls']);
          }, 3000);
        },
        error => {
          console.error(' Error updating poll:', error);
        }
      );
  }
  



onYearChange(year: string | number, event: Event) {
  const inputElement = event.target as HTMLInputElement;
  if (!inputElement) return;
  const isChecked = inputElement.checked;

  if (year === "all") {
    if (isChecked) {
      this.allYearsSelected = true;
      this.selectedYears = new Set(this.availableYears);
      this.selectedClasses = new Set(
        this.availableYears.flatMap(y => this.classesByYear[y]?.map(c => c.ClassID) || [])
      );
    } else {
      this.allYearsSelected = false;
      this.selectedYears.clear();
      this.selectedClasses.clear();
    }
  } else {
    if (isChecked) {
      this.allYearsSelected = false;
      this.selectedYears.add(Number(year));

      const newClasses = this.classesByYear[year] || [];
      newClasses.forEach(classItem => this.selectedClasses.add(classItem.ClassID));
    } else {
      this.selectedYears.delete(Number(year));

      const classesToRemove = this.classesByYear[year] || [];
      classesToRemove.forEach(classItem => this.selectedClasses.delete(classItem.ClassID));

      this.allYearsSelected = false;
    }
  }

  //  Update class list based on selected years
  this.filteredClasses = Array.from(this.selectedYears)
    .sort((a, b) => a - b)
    .flatMap(year => this.classesByYear[year] || []);

  this.updateForm();
}


toggleClassSelection(classId: number, event: Event) {
  if (!classId || isNaN(classId)) return;

  const inputElement = event.target as HTMLInputElement;
  if (!inputElement) return;
  const isChecked = inputElement.checked;

  if (isChecked) {
    this.selectedClasses.add(classId);
  } else {
    this.selectedClasses.delete(classId);
    this.allYearsSelected = false;
  }

  this.updateForm();
}


updateForm() {
  this.pollForm.patchValue({
    allYears: this.allYearsSelected,
    year: Array.from(this.selectedYears), 
    class: Array.from(this.selectedClasses) 
  });

}

  goBack() {
    this.router.navigate(['/polls']);
  }
}
