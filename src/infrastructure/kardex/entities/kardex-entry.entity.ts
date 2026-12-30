import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'kardex_entries' })
export class KardexEntryEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'investment_id', type: 'bigint' })
  investmentId: string;

  @Column({ name: 'entry_date', type: 'date' })
  entryDate: string;

  @Column({ type: 'varchar', length: 255 })
  detail: string;

  @Column({
    name: 'liquidation_detail',
    type: 'varchar',
    length: 255,
    default: '',
  })
  liquidationDetail: string;

  @Column({
    name: 'liquidation_title',
    type: 'varchar',
    length: 255,
    default: '',
  })
  liquidationTitle: string;

  @Column({ name: 'movement_type_id', type: 'bigint' })
  movementTypeId: string;

  @Column({ name: 'investor_user_id', type: 'bigint', nullable: true })
  investorUserId: string | null;

  @Column({ name: 'avg_weight', type: 'numeric', precision: 10, scale: 2 })
  avgWeight: number;

  @Column({ name: 'entry_quantity', type: 'integer', default: 0 })
  entryQuantity: number;

  @Column({
    name: 'entry_kilos',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
  })
  entryKilos: number;

  @Column({ name: 'exit_quantity', type: 'integer', default: 0 })
  exitQuantity: number;

  @Column({
    name: 'exit_kilos',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
  })
  exitKilos: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  total: number;

  @Column({
    name: 'price_per_kilo',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
  })
  pricePerKilo: number;

  @Column({
    name: 'shrinkage_kilos',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
  })
  shrinkageKilos: number;

  @Column({
    name: 'shrinkage_percent',
    type: 'numeric',
    precision: 5,
    scale: 2,
    default: 0,
  })
  shrinkagePercent: number;

  @Column({
    name: 'initial_weight_per_head',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  initialWeightPerHead: number;

  @Column({
    name: 'distribution_commission',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  distributionCommission: number;

  @Column({
    name: 'feed_cost',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  feedCost: number;

  @Column({
    name: 'property_commission',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  propertyCommission: number;

  @Column({
    name: 'property_feed_cost',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  propertyFeedCost: number;

  @Column({
    name: 'transport_description',
    type: 'varchar',
    length: 255,
    default: '',
  })
  transportDescription: string;

  @Column({
    name: 'other_expenses_description',
    type: 'varchar',
    length: 255,
    default: '',
  })
  otherExpensesDescription: string;

  @Column({
    name: 'other_expenses_2_description',
    type: 'varchar',
    length: 255,
    default: '',
  })
  otherExpenses2Description: string;

  @Column({
    name: 'other_expenses_3_description',
    type: 'varchar',
    length: 255,
    default: '',
  })
  otherExpenses3Description: string;

  @Column({
    name: 'commission_percent',
    type: 'numeric',
    precision: 5,
    scale: 2,
    default: 0,
  })
  commissionPercent: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  commission: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  transport: number;

  @Column({
    name: 'other_expenses',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  otherExpenses: number;

  @Column({
    name: 'other_expenses_2',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  otherExpenses2: number;

  @Column({
    name: 'other_expenses_3',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  otherExpenses3: number;

  @Column({ name: 'is_deleted', type: 'boolean', default: false })
  isDeleted: boolean;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
