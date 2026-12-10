import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { ContractService } from '../../../core/services/contract.service';
import { Contract, ContractStatus } from '../../../core/models/application.model';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';

@Component({
  selector: 'app-admin-contracts',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, CommonModule, FormsModule,
    MatCardModule, MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule,
    MatTooltipModule, TranslateModule
  ],
  templateUrl: './contracts.html',
  styleUrl: './contracts.scss'
})
export class AdminContractsComponent implements OnInit {
  private readonly contractService = inject(ContractService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  readonly loading = signal(true);
  readonly contracts = signal<Contract[]>([]);
  readonly filtered = signal<Contract[]>([]);

  statusFilter = '';
  readonly statuses = ['', 'PENDING', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'REJECTED'];
  displayedColumns = ['id', 'projectId', 'clientId', 'freelancerId', 'payment', 'status', 'startDate', 'endDate', 'actions'];

  readonly ContractStatus = ContractStatus;

  ngOnInit(): void {
    this.loadContracts();
  }

  loadContracts(): void {
    this.loading.set(true);
    this.contractService.getAll().subscribe({
      next: (contracts) => {
        this.contracts.set(contracts);
        this.applyFilters();
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  applyFilters(): void {
    let result = this.contracts();
    if (this.statusFilter) {
      result = result.filter(c => c.status === this.statusFilter);
    }
    this.filtered.set(result);
  }

  cancelContract(contract: Contract): void {
    this.confirm.ask({ message: 'CONTRACTS.CANCEL_CONFIRM', confirm: 'CONTRACTS.CANCEL', danger: true })
      .subscribe(ok => { if (ok) this.doCancel(contract); });
  }

  private doCancel(contract: Contract): void {
    this.contractService.updateStatus(contract.id!, ContractStatus.CANCELLED).subscribe({
      next: () => {
        this.notify.success('TOAST.CONTRACT_CANCELLED');
        this.loadContracts();
      },
      error: () => {} // message shown by errorInterceptor
    });
  }

  getStatusColor(status?: string): string {
    switch (status) {
      case 'ACTIVE': return '#004E89';
      case 'COMPLETED': return '#00B894';
      case 'CANCELLED': return '#E74C3C';
      case 'PENDING': return '#FDCB6E';
      case 'REJECTED': return '#636E72';
      default: return '#636E72';
    }
  }
}
