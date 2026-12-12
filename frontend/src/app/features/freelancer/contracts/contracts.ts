import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { WriteButtonComponent } from '../../../shared/components/write-button/write-button';
import { TranslateModule } from '@ngx-translate/core';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { ContractService } from '../../../core/services/contract.service';
import { Contract, ContractStatus } from '../../../core/models/application.model';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';

@Component({
  selector: 'app-freelancer-contracts',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, CommonModule,
    MatCardModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    TranslateModule, WriteButtonComponent
  ],
  templateUrl: './contracts.html',
  styleUrl: './contracts.scss'
})
export class FreelancerContractsComponent implements OnInit {
  private readonly contractService = inject(ContractService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  readonly loading = signal(true);
  readonly contracts = signal<Contract[]>([]);
  readonly ContractStatus = ContractStatus;

  ngOnInit(): void {
    this.contractService.getMine().subscribe({
      next: (contracts) => {
        this.contracts.set(contracts);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  acceptContract(contract: Contract): void {
    this.confirm.ask({ message: 'CONTRACTS.ACCEPT_CONFIRM', confirm: 'FREELANCER.CONTRACTS.ACCEPT' })
      .subscribe(ok => { if (ok) this.doAccept(contract); });
  }

  private doAccept(contract: Contract): void {
    this.contractService.accept(contract.id!).subscribe({
      next: (updated) => {
        this.contracts.update(list => list.map(c => c.id === updated.id ? updated : c));
        this.notify.success('TOAST.CONTRACT_ACCEPTED');
      },
      error: () => {} // message shown by errorInterceptor
    });
  }

  rejectContract(contract: Contract): void {
    this.confirm.ask({ message: 'CONTRACTS.REJECT_CONFIRM', confirm: 'FREELANCER.CONTRACTS.REJECT', danger: true })
      .subscribe(ok => { if (ok) this.doReject(contract); });
  }

  private doReject(contract: Contract): void {
    this.contractService.reject(contract.id!).subscribe({
      next: (updated) => {
        this.contracts.update(list => list.map(c => c.id === updated.id ? updated : c));
        this.notify.info('TOAST.CONTRACT_REJECTED');
      },
      error: () => {} // message shown by errorInterceptor
    });
  }

  cancelContract(contract: Contract): void {
    this.confirm.ask({ message: 'CONTRACTS.CANCEL_CONFIRM', confirm: 'CONTRACTS.CANCEL', danger: true })
      .subscribe(ok => { if (ok) this.doCancel(contract); });
  }

  private doCancel(contract: Contract): void {
    this.contractService.cancel(contract.id!).subscribe({
      next: (updated) => {
        this.contracts.update(list => list.map(c => c.id === updated.id ? updated : c));
        this.notify.info('TOAST.CONTRACT_CANCELLED');
      },
      error: () => {} // message shown by errorInterceptor
    });
  }

  getStatusColor(status?: string): string {
    switch (status) {
      case 'PENDING': return '#FDCB6E';
      case 'ACTIVE': return '#004E89';
      case 'COMPLETED': return '#00B894';
      case 'CANCELLED': return '#E74C3C';
      case 'REJECTED': return '#636E72';
      default: return '#636E72';
    }
  }
}
