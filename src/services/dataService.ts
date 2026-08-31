/**
 * Unified Radiance Data Service
 * Modular local-first facade backed by IndexedDB (Dexie.js)
 */
import { AuthService } from './authService';
import { ServiceService } from './serviceService';
import { CustomerService } from './customerService';
import { OrderService } from './orderService';
import { PaymentService } from './paymentService';
import { ExpenseService } from './expenseService';
import { BonusService } from './bonusService';
import { RewardService } from './rewardService';
import { BackupService } from './backupService';
import { ReportService } from './reportService';
import { PdfService } from './pdfService';
import { UserSettingsService } from './userSettingsService';

import {
  Customer,
  EmployeeBonus,
  Expense,
  ExpenseCategory,
  ImportHistoryItem,
  CustomerImportRow,
  NotificationItem,
  Order,
  OrderProgress,
  OrderStatus,
  Payment,
  PaymentMethod,
  PaymentStatus,
  PointTransaction,
  Profile,
  Reward,
  Service,
  Vehicle,
  VehiclePhoto,
} from '../types';

export class RadianceDataService {
  // Profiles / Users
  static getProfiles = AuthService.getAllProfiles;
  static getHelpers = AuthService.getHelpers;
  static getProfileById = AuthService.getProfileById;
  static getProfileByPhone = AuthService.getProfileByPhoneOrUsername;
  static getProfileByPhoneOrUsername = AuthService.getProfileByPhoneOrUsername;
  static saveProfile = AuthService.saveProfile;
  static createProfile = AuthService.createProfile;
  static updateMyProfile = AuthService.updateMyProfile;
  static updateProfileByAdmin = AuthService.updateProfileByAdmin;
  static changePasswordOrPin = AuthService.changePasswordOrPin;
  static adminResetSecret = AuthService.adminResetSecret;
  static toggleUserStatus = AuthService.toggleUserStatus;
  static deleteProfile = AuthService.deleteProfile;

  // User Settings / Preferences
  static getUserSettings = UserSettingsService.getSettingsByUserId;
  static saveUserSettings = UserSettingsService.saveSettings;

  // Customers & Vehicles
  static getCustomers = CustomerService.getCustomers;
  static getCustomerById = CustomerService.getCustomerById;
  static findCustomerByPhone = CustomerService.findCustomerByPhone;
  static saveCustomer = CustomerService.saveCustomer;
  static createCustomer = CustomerService.saveCustomer;
  static deleteCustomer = CustomerService.deleteCustomer;
  static addVehicle = CustomerService.addVehicle;
  static addVehicleToCustomer = (arg1: any, arg2?: any) => {
    if (typeof arg1 === 'string') {
      return CustomerService.addVehicle({ ...arg2, customer_id: arg1 });
    }
    return CustomerService.addVehicle(arg1);
  };
  static updateVehicle = CustomerService.updateVehicle;
  static deleteVehicle = CustomerService.deleteVehicle;
  static getAllVehicles = CustomerService.getAllVehicles;
  static importCustomersBatch = CustomerService.importCustomersBatch;
  static batchUpsertCustomers = CustomerService.importCustomersBatch;
  static getImportHistory = CustomerService.getImportHistory;
  static clearImportHistory = CustomerService.clearImportHistory;

  // Services
  static getServices = ServiceService.getServices;
  static getServiceById = ServiceService.getServiceById;
  static saveService = ServiceService.saveService;
  static createService = ServiceService.saveService;
  static updateService = (arg1: any, arg2?: any) => {
    if (typeof arg1 === 'string') {
      return ServiceService.saveService({ ...arg2, id: arg1 });
    }
    return ServiceService.saveService(arg1);
  };
  static toggleServiceStatus = ServiceService.toggleServiceStatus;
  static deleteService = ServiceService.deleteService;
  static resetToDefaultServices = ServiceService.resetToDefaultServices;
  static exportServicesToExcel = ServiceService.exportToExcel;
  static exportPricelistToPdf = ServiceService.exportPricelistToPdf;
  static parseExcelForImport = ServiceService.parseExcelForImport;
  static commitImportServices = ServiceService.commitImportServices;

  // Orders
  static getOrders = OrderService.getOrders;
  static getOrderById = OrderService.getOrderById;
  static getOrderByInvoice = OrderService.getOrderByInvoice;
  static createOrder = OrderService.createOrder;
  static createOrderAtomic = OrderService.createOrder;
  static updateOrderStatus = OrderService.updateOrderStatus;
  static assignHelper = OrderService.assignHelper;
  static assignHelperToOrder = (orderId: string, helperId: string) =>
    OrderService.assignHelper(orderId, helperId);
  static addVehiclePhoto = OrderService.addVehiclePhoto;
  static deleteVehiclePhoto = OrderService.deleteVehiclePhoto;

  // Payments
  static getPayments = PaymentService.getPayments;
  static recordPayment = PaymentService.recordPayment;

  // Expenses
  static getExpenseCategories = ExpenseService.getCategories;
  static saveExpenseCategory = ExpenseService.saveCategory;
  static deleteExpenseCategory = ExpenseService.deleteCategory;
  static getExpenses = ExpenseService.getExpenses;
  static saveExpense = ExpenseService.saveExpense;
  static addExpense = ExpenseService.saveExpense;
  static deleteExpense = ExpenseService.deleteExpense;

  // Bonuses
  static getBonuses = BonusService.getBonuses;
  static updateBonusStatus = BonusService.updateBonusStatus;
  static markBonusAsPaid = (id: string) => BonusService.updateBonusStatus(id, 'paid');
  static batchPayBonuses = BonusService.batchPayBonuses;

  // Rewards & Points
  static getRewards = RewardService.getRewards;
  static saveReward = RewardService.saveReward;
  static createReward = RewardService.saveReward;
  static deleteReward = RewardService.deleteReward;
  static getPointTransactions = RewardService.getPointTransactions;
  static redeemReward = RewardService.redeemReward;

  // Backup, Restore & Maintenance
  static getDatabaseStats = BackupService.getDatabaseStats;
  static exportFullJsonBackup = BackupService.exportFullJsonBackup;
  static validateJsonBackup = BackupService.validateJsonBackup;
  static restoreFullJsonBackup = BackupService.restoreFullJsonBackup;
  static resetDatabaseToFactory = BackupService.resetDatabaseToFactory;
  static resetDemoData = BackupService.resetDatabaseToFactory;
  static exportComprehensiveExcelBackup = BackupService.exportComprehensiveExcelBackup;

  // Statistics & Reports
  static getDashboardStats = ReportService.getDashboardStats;

  // PDF
  static generateInvoicePdf = PdfService.generateInvoicePdf;
  static generateFinancialReportPdf = PdfService.generateFinancialReportPdf;
  static generateCustomerDirectoryPdf = PdfService.generateCustomerDirectoryPdf;
}

export {
  AuthService,
  CustomerService,
  OrderService,
  PaymentService,
  ExpenseService,
  BonusService,
  RewardService,
  BackupService,
  ReportService,
  PdfService,
};
