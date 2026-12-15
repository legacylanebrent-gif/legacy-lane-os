import { BASE_CONTRACT_TEMPLATE, contractValues, fillContractText } from './baseContract';

// THE THREE CONTRACT RENDITIONS an operator can use as their standard contract.
// All three cover the same engagement (authority, deposit, commission split,
// cancellation, liability) and all use the same merge tokens, so the sale's own
// records fill every one of them the same way. An operator can also upload their
// own contract instead; that wording lives on their OperatorContractSettings
// record. This is the operator's wording, not legal advice.

const PLAIN_LANGUAGE_TEMPLATE = `ESTATE SALE SERVICES AGREEMENT

Date: {{CONTRACT_DATE}}
Property: {{PROPERTY_ADDRESS}}
Client: {{CLIENT_NAME}}
Company: {{COMPANY_NAME}}

1. WHO WE ARE AND WHAT THIS IS
This agreement is between {{COMPANY_NAME}} ("we", "us") and {{CLIENT_NAME}} ("you", "Client") for the purpose of selling the contents of the property listed above. By signing, you confirm that you are the legal owner of the property or the personal representative of the estate, and that you have the authority to sell the contents. If you are acting for an estate, you agree to supply a copy of the deed, letters testamentary, letters of administration with will annexed, or letters of administration.

2. YOUR PROMISES ABOUT THE PROPERTY
You confirm that the contents are free of liens and encumbrances, that you hold good title to them, and that clear title passes to each buyer at the time of sale. You agree to hold {{COMPANY_NAME}}, its employees and volunteers harmless from any claim arising from an ownership dispute before, during, or after the sale.

3. SALE DATES
The live estate sale will be held on {{SALE_DATES}}. Online sales may begin before and continue after those dates.

4. DEPOSIT
A deposit of {{DEPOSIT}} is payable to {{COMPANY_NAME}} to hold the sale dates. The deposit is applied to our share of the net proceeds after the sale.

5. WHAT IS SOLD
You will remove anything you are keeping, or clearly mark it "sold", before we begin preparation. Any item left on the premises ten (10) days before the sale is included in the sale. If an unmarked item is removed after that point, {{COMPANY_NAME}} may charge a 30% commission on its appraised value and deduct it from your share of the net proceeds.

6. WHAT WE DO
{{COMPANY_NAME}} pays for advertising before the sale, including website listings, paid social media, email to our client list, and directional signs. We supply the tables, supplies and labor needed to organize, display, price and sell the contents. Pricing decisions are ours, after any reserve price you set. Household items that are not sellable may be donated or discarded at your discretion; personal papers are set aside for you. Delivery of sold items is not included. If a dumpster or trash hauling is needed, that cost is deducted from your share of the net proceeds. We clear our own tables, equipment and supplies within 5-7 days after the sale. We are not responsible for soiled carpets, floors, baseboards, walls, windows or counters resulting from preparation, the sale, or removal of items. We handle all cash and change for the sale; we do not accept checks on sale day, and we accept credit cards for purchases over $100. No client or family member attends the sale unless we agree in advance, because it reduces sales. We research valuable items and price merchandise so it sells for the best price; most items under $10 are not individually tagged and are priced at checkout. We may sell an item before the live sale (collectibles, rare items) when that gets the better price.

7. ACCESS
We need a house key, lockbox code or garage access while preparing, no later than 3 days before the sale, and preferably 7 days before the sale.

8. HOW PROCEEDS ARE SPLIT
You keep {{SELLER_SPLIT}}% and {{COMPANY_NAME}} receives {{COMMISSION_RATE}}% of total gross sales. Minimum fee: {{MINIMUM_FEE}}. Net proceeds are paid to you within 24 hours after contents removal is complete, by cash or check. Disbursements to other parties named in this agreement are your responsibility, and {{COMPANY_NAME}} is not liable for them. We provide a written list of the items sold and the amounts, general in nature. After the live sale, remaining items may be sold online at our discretion; as those sell you are notified, and commission is paid at the end of the month in one lump sum.

9. CANCELLATION
If you cancel within 14 days of the sale date, the deposit is not returned. If you cancel more than 14 days before the sale, the deposit is returned within 7 business days.

10. LIABILITY
You will not hold {{COMPANY_NAME}}, its employees or volunteers liable for accidents, injury or theft on the property. {{COMPANY_NAME}} carries its own insurance; the home must carry a current policy covering theft, fire and accidents. By signing, you agree to indemnify {{COMPANY_NAME}} for property damage or loss. Liability for illness or harm to visitors in the home is released, as is any related liability of {{COMPANY_NAME}}, its staff or participants. If any provision of this agreement is later found invalid or unenforceable, the rest remains in full effect.

11. CLEANOUT (OPTIONAL, SEPARATE COST)
Cleanout is available at additional cost and is not required. If used, the home is emptied and broom swept; deeper cleaning is outside the scope. Dumpster and labor costs come from the proceeds, and anything beyond the agreed service is approved by you first. Reserve pricing may be used for items you want returned if they do not sell. Online sales are at the discretion of you and {{COMPANY_NAME}}; items are gathered, photographed and documented first. Papers and personal items are kept in a room closed to the public; shredding is your responsibility.

12. SIGNATURES

    [  ]  I have read this agreement and agree to all of the terms above.

ACCEPTED AND AGREED TO this {{CONTRACT_DATE}}

PRINTED CLIENT NAME: {{CLIENT_NAME}} (owner)

SIGNATURE OF CLIENT: __________________________________________

PRINTED REPRESENTATIVE NAME: {{REPRESENTATIVE}} - {{COMPANY_NAME}}

SIGNATURE OF REPRESENTATIVE: __________________________________

CLIENT INFORMATION
Name(s): {{CLIENT_NAME}}
Email: _________________________________________  Phone(s): _______________________________
Future Mailing Address: ___________________________________________`;

const FULL_SERVICE_TEMPLATE = `ESTATE LIQUIDATION SERVICES AGREEMENT — FULL SERVICE

This Agreement is made on {{CONTRACT_DATE}} between {{COMPANY_NAME}} ("Company") and {{CLIENT_NAME}} ("Client") for the liquidation of the contents of the estate located at {{PROPERTY_ADDRESS}}.

SECTION 1 — AUTHORITY
Client warrants that they are:

    [  ]  the legal Owner of the property, or
    [  ]  the Personal Representative of an Estate, and agrees to supply a copy of the Property Deed, Letters Testamentary, Letters of Administration with Will Annexed, or Letters of Administration as evidence of that authority.

Client further warrants that the property is unencumbered, that Client has the authority to sell it, that Client holds good title to all items, that all items are free of liens and encumbrances, and that good title passes to each purchaser at the time of sale. Client agrees to indemnify {{COMPANY_NAME}}, its employees and volunteers against any claim arising out of an ownership dispute before, during, or after the sale.

SECTION 2 — SCHEDULE
The live estate sale will be held on {{SALE_DATES}}. Online sales may pre-date and post-date the live sale. The preparation schedule is set by the Company: access is requested no later than three (3) days before the sale, preferably seven (7) days before, and the Company clears its own tables, equipment and supplies within 5-7 days after the sale closes.

SECTION 3 — DEPOSIT AND FEES
A deposit of {{DEPOSIT}} is payable to {{COMPANY_NAME}} to secure the sale dates and is applied to the Company's share of net proceeds after the sale. Advertising costs are paid by the Company, including website listings, paid social media, email to the Company's client list, and directional signage. Newspaper advertising is used only when it is likely to be effective. Any dumpster or trash hauling fee is deducted from net client proceeds. Cleanout, if contracted, is billed at additional cost as described in Section 7.

SECTION 4 — MERCHANDISE AND PRICING
Client removes, or clearly marks "sold", every item that is not part of the sale before preparation begins. Any item remaining on the premises ten (10) days before the sale is included in the sale. If an unmarked item is removed after that point, the Company reserves the right to charge a 30% commission on its appraised value and deduct it from the Client's share of net proceeds. The Company supplies everything needed to organize, display, price and sell the contents, and reserves the right to make all pricing decisions after any reserve prices are set. Retail prices are not the expectation; the majority of attendees are looking for value. Items under $10 are generally not individually tagged and are bundled and priced at checkout. Valuable items are researched and priced individually. The Company may sell an item before the live sale (collectibles, rare items) when doing so achieves a better price.

SECTION 5 — BUYOUT OPTION
Client may accept a buyout offer for all or part of the merchandise instead of, or before, the live sale. A buyout is offered only in writing, stating the items included, the amount, the payment terms and the removal deadline. Client's written approval is required before any buyout is accepted, and merchandise Client has retained or excluded is never included. A buyout replaces the commission on the items it covers; the Company's share of a buyout is {{COMMISSION_RATE}}% of the buyout amount, subject to the minimum fee in Section 6. If a buyout covers the entire sale, the live sale dates may be cancelled by mutual written agreement, and Section 9 applies to the deposit.

SECTION 6 — PROCEEDS
Client keeps {{SELLER_SPLIT}}% and {{COMPANY_NAME}} receives {{COMMISSION_RATE}}% of total gross sales. Minimum fee: {{MINIMUM_FEE}}. Net proceeds, once contents removal is complete, are disbursed to Client within 24 hours by cash or check. Disbursements among other stakeholders are the Client's responsibility; the Company is not liable for them. The Company provides a written inventory list of items sold and amounts, general in nature. After the live sale, remaining items may be sold online at the Company's discretion; the Client is notified as online sales are made, and commission on those sales is paid at the end of the current month as one lump sum.

SECTION 7 — CLEANOUT AND DISPOSAL
Cleanout services are provided only when contracted, at additional cost, with no obligation to purchase them. When used, the home is emptied and broom swept; cleaning beyond sweeping is outside the scope. Dumpster charges and the labor to fill it come from the proceeds of the sale; anything beyond the agreed service is approved by the Client before work continues. Unsold household contents are donated to a non-profit organization or discarded, and the Client is contacted before anything is discarded. Items of a personal nature are set aside for safekeeping. The Company does not deliver sold items. Reserve pricing should be used only for items the Client wants to keep if they do not sell.

SECTION 8 — CONDUCT OF THE SALE
The Company handles all cash and change for the sale, does not accept checks on sale day, and accepts credit cards for purchases over $100. No client or relative of the estate is present during the sale unless permission is granted in advance; attendance by family typically makes buying customers uncomfortable and reduces sales. Papers and personal items are stored in a room closed to the public, and shredding is the Client's responsibility. The Company is not responsible for soiled carpets, floors, baseboards, walls, windows or counters resulting from preparation, the sale, or removal of items after the sale.

SECTION 9 — CANCELLATION
If the Client cancels within 14 days of the scheduled sale date, the deposit is not returned. If the Client cancels more than 14 days before the sale, the deposit is returned within 7 business days.

SECTION 10 — INSURANCE AND LIABILITY
The Client will not hold {{COMPANY_NAME}}, its employees or volunteers liable for accidents, injury or theft on the property. The Company carries its own insurance, and the home must carry a current policy covering theft, fire and accident. By signing, the Client agrees to indemnify the Company for property damage or loss. All liability for illness or harm to visitors in the home is released, including any related liability of the Company, its staff or participants in the sale. If any provision of this Agreement is later deemed invalid or unenforceable, the balance remains in full force and effect.

SECTION 11 — ACCEPTANCE

    [  ]  I have read this Agreement and agree to all of its terms.

ACCEPTED AND AGREED TO this {{CONTRACT_DATE}}

PRINTED CLIENT NAME: {{CLIENT_NAME}} (owner)

SIGNATURE OF CLIENT: __________________________________________

PRINTED REPRESENTATIVE NAME: {{REPRESENTATIVE}} - {{COMPANY_NAME}}

SIGNATURE OF REPRESENTATIVE: __________________________________

CLIENT INFORMATION
Name(s): {{CLIENT_NAME}}
Email: _________________________________________  Phone(s): _______________________________
Future Mailing Address: ___________________________________________`;

export const CONTRACT_TEMPLATES = [
  {
    id: 'standard_commission',
    name: 'Standard Commission Sale',
    blurb: 'The full working agreement: deposit, payment terms, proceeds split, cancellation and held-harmless, plus optional cleanout.',
    template: BASE_CONTRACT_TEMPLATE,
  },
  {
    id: 'plain_language',
    name: 'Plain-Language Commission Sale',
    blurb: 'The same commercial terms written as twelve short numbered sections, in everyday language.',
    template: PLAIN_LANGUAGE_TEMPLATE,
  },
  {
    id: 'full_service_buyout',
    name: 'Full-Service with Buyout Option',
    blurb: 'Eleven sections with a written buyout option, online follow-on sales and a detailed cleanout scope.',
    template: FULL_SERVICE_TEMPLATE,
  },
];

export const DEFAULT_CONTRACT_TEMPLATE_ID = 'standard_commission';

// The facts the app fills in. Operators can type these tokens into their own
// uploaded contract and they are replaced the same way.
export const CONTRACT_MERGE_FIELDS = [
  { token: '{{COMPANY_NAME}}', label: 'Your company name' },
  { token: '{{CLIENT_NAME}}', label: 'Client name' },
  { token: '{{PROPERTY_ADDRESS}}', label: 'Property address' },
  { token: '{{SALE_DATES}}', label: 'Sale dates' },
  { token: '{{CONTRACT_DATE}}', label: "Today's date" },
  { token: '{{REPRESENTATIVE}}', label: 'Your representative' },
  { token: '{{DEPOSIT}}', label: 'Deposit' },
  { token: '{{COMMISSION_RATE}}', label: 'Commission %' },
  { token: '{{SELLER_SPLIT}}', label: 'Client % of gross' },
  { token: '{{MINIMUM_FEE}}', label: 'Minimum fee' },
];

export function templateById(id) {
  return CONTRACT_TEMPLATES.find(t => t.id === id) || CONTRACT_TEMPLATES[0];
}

export function standardContractLabel(standard) {
  if (!standard) return 'Built-in standard contract';
  if (standard.source === 'uploaded') return standard.contract_title || standard.file_name || 'Your uploaded contract';
  return templateById(standard.template_id).name;
}

// The operator's standard contract, filled with this sale's own facts. With no
// saved standard it falls back to the built-in rendition, so a sale always opens
// with a contract to work from.
export function standardContractText(standard, ctx) {
  const raw = standard?.contract_body?.trim()
    ? standard.contract_body
    : templateById(standard?.template_id).template;
  return fillContractText(raw, contractValues(ctx));
}

// Readable preview: tokens shown as the fact they stand for, so an operator can
// read a rendition without a sale behind it.
export function readablePreview(text) {
  return CONTRACT_MERGE_FIELDS.reduce(
    (out, f) => out.split(f.token).join(`[${f.label}]`),
    text,
  );
}