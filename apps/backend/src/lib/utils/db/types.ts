

/*                                   ENUMS                                    */

import type { Prisma } from "../../../../prisma/generated/prisma"

export {
    Role,
    ReferralSource,
    LeadStatus,
    FieldType,
    DocumentStatus,
    ServiceRequestStatus,
    CommissionType,
    CommissionStatus,
    DiscountType,
    PaymentMethod,
    PaymentStatus
} from "../../../../prisma/generated/prisma/client"

/*                               CREATE INPUTS                                */

export type UserCreate = Prisma.UserCreateInput
export type SessionCreate = Prisma.SessionCreateInput
export type AccountCreate = Prisma.AccountCreateInput
export type VerificationCreate = Prisma.VerificationCreateInput
export type KioskCreate = Prisma.KioskCreateInput
export type CustomerCreate = Prisma.CustomerCreateInput
export type LeadCreate = Prisma.LeadCreateInput
export type ServiceCreate = Prisma.ServiceCreateInput
export type DocumentTypeCreate = Prisma.DocumentTypeCreateInput
export type DocumentFieldCreate = Prisma.DocumentFieldCreateInput
export type ServiceDocumentCreate = Prisma.ServiceDocumentCreateInput
export type ServiceRequestCreate = Prisma.ServiceRequestCreateInput
export type ServiceRequestDocumentCreate = Prisma.ServiceRequestDocumentCreateInput
export type DocumentFieldValueCreate = Prisma.DocumentFieldValueCreateInput
export type ServicePricingCreate = Prisma.ServicePricingCreateInput
export type TaxCreate = Prisma.TaxCreateInput
export type ServicePricingTaxCreate = Prisma.ServicePricingTaxCreateInput
export type OfferCreate = Prisma.OfferCreateInput
export type ServicePricingOfferCreate = Prisma.ServicePricingOfferCreateInput
export type PaymentCreate = Prisma.PaymentCreateInput
export type CommissionRuleCreate = Prisma.CommissionRuleCreateInput
export type CommissionCreate = Prisma.CommissionCreateInput

/*                               UPDATE INPUTS                                */

export type UserUpdate = Prisma.UserUpdateInput
export type SessionUpdate = Prisma.SessionUpdateInput
export type AccountUpdate = Prisma.AccountUpdateInput
export type VerificationUpdate = Prisma.VerificationUpdateInput
export type KioskUpdate = Prisma.KioskUpdateInput
export type CustomerUpdate = Prisma.CustomerUpdateInput
export type LeadUpdate = Prisma.LeadUpdateInput
export type ServiceUpdate = Prisma.ServiceUpdateInput
export type DocumentTypeUpdate = Prisma.DocumentTypeUpdateInput
export type DocumentFieldUpdate = Prisma.DocumentFieldUpdateInput
export type ServiceDocumentUpdate = Prisma.ServiceDocumentUpdateInput
export type ServiceRequestUpdate = Prisma.ServiceRequestUpdateInput
export type ServiceRequestDocumentUpdate = Prisma.ServiceRequestDocumentUpdateInput
export type DocumentFieldValueUpdate = Prisma.DocumentFieldValueUpdateInput
export type ServicePricingUpdate = Prisma.ServicePricingUpdateInput
export type TaxUpdate = Prisma.TaxUpdateInput
export type ServicePricingTaxUpdate = Prisma.ServicePricingTaxUpdateInput
export type OfferUpdate = Prisma.OfferUpdateInput
export type ServicePricingOfferUpdate = Prisma.ServicePricingOfferUpdateInput
export type PaymentUpdate = Prisma.PaymentUpdateInput
export type CommissionRuleUpdate = Prisma.CommissionRuleUpdateInput
export type CommissionUpdate = Prisma.CommissionUpdateInput

/*                                   UTILS                                    */

export type Decimal = Prisma.Decimal
export type Tx = Prisma.TransactionClient