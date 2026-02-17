import { Routes } from '@angular/router';
import { PollCreationComponent } from './poll-creation/poll-creation.component';
import { ViewPollsComponent } from './view-polls/view-polls.component';
import { LoginComponent } from './login/login.component';
import { VotePollComponent } from './vote-poll/vote-poll.component';
import { ViewResultsComponent } from './view-results/view-results.component';
import { AmendPollComponent } from './amend-poll/amend-poll.component';
import { OnboardingStudentComponent } from './onboarding-student/onboarding-student.component';
import { OnboardingLecturerComponent } from './onboarding-lecturer/onboarding-lecturer.component';
import { AuthGuard } from './auth.guard'; 

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' }, 

  //  Public Routes
  { path: 'login', component: LoginComponent }, 
  { path: 'onboarding-student', component: OnboardingStudentComponent }, 
  { path: 'onboarding-lecturer', component: OnboardingLecturerComponent }, 

  //  Secure Routes (Require Authentication)
  { path: 'polls', component: ViewPollsComponent, canActivate: [AuthGuard] }, 
  { path: 'poll-creation', component: PollCreationComponent, canActivate: [AuthGuard] }, 
  { path: 'vote/:pollId', component: VotePollComponent, canActivate: [AuthGuard] },
  { path: 'results/:pollId', component: ViewResultsComponent, canActivate: [AuthGuard] },
  { path: 'amend/:pollId', component: AmendPollComponent, canActivate: [AuthGuard] },

  { path: '**', redirectTo: 'login' }, // Fallback route
];
