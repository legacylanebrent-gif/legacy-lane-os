import { asArray } from '@/components/saleops/saleDecisionModel';

// THE STANDARD ESTATE SALE CONTRACT — the operator's own base contract, stored
// here as the starting wording for every sale. EstateSalen only fills in facts it
// already has (client, property, sale dates, commission, deposit, representative).
// Anything unknown stays a visible blank line; nothing is invented. The operator
// edits the text freely before it is sent — the wording is theirs, not legal advice.

const BLANK = '______________________';

const dateRange = (dates) =>
  asArray(dates).map((d) => d?.date).filter(Boolean).sort().join(', ');

export function contractValues({ sale, deal, preparedBy, deposit, commissionRate }) {
  const rate = commissionRate != null && commissionRate !== ''
    ? Number(commissionRate)
    : (deal?.commission_rate ?? null);
  const address = [
    sale?.property_address?.street,
    sale?.property_address?.city,
    sale?.property_address?.state,
    sale?.property_address?.zip,
  ].filter(Boolean).join(', ');
  return {
    '{{CONTRACT_DATE}}': new Date().toLocaleDateString(),
    '{{COMPANY_NAME}}': sale?.operator_name || '',
    '{{CLIENT_NAME}}': deal?.client_name || '',
    '{{PROPERTY_ADDRESS}}': address || deal?.property_address || '',
    '{{SALE_DATES}}': dateRange(sale?.sale_dates),
    '{{REPRESENTATIVE}}': preparedBy || '',
    '{{DEPOSIT}}': deposit == null || deposit === '' ? '' : String(deposit),
    '{{COMMISSION_RATE}}': rate == null || Number.isNaN(rate) ? '' : String(rate),
    '{{SELLER_SPLIT}}': rate == null || Number.isNaN(rate) ? '' : String(100 - rate),
    '{{MINIMUM_FEE}}': deal?.minimum_fee != null ? `$${Number(deal.minimum_fee).toLocaleString()}` : '',
  };
}

export const BASE_CONTRACT_TEMPLATE = `This Agreement is made this day of {{CONTRACT_DATE}} for the sole purpose of liquidating the contents of an estate located at:

{{PROPERTY_ADDRESS}}   (Client – {{CLIENT_NAME}})

Agreement is by and between {{COMPANY_NAME}} and {{CLIENT_NAME}} (Estate Owner/POA/executor) who hereby warrants that he/she is:

    [  ]  the legal Owner of the property (hereafter referred to as "Client") or is

    [  ]  the "Personal Representative" of an Estate (hereafter referred to as "Client") and as evidence of your authority to administer the estate, you agree to supply a copy of one of the following: "Property Deed," "Letters Testamentary," "Letters of Administration with Will Annexed," or "Letters of Administration."

The terms applicable to this Agreement are as follows:

Client represents and warrants that the property covered by this agreement is unencumbered property, he/she has the authority to sell the property and has/had GOOD TITLE to all the property, and all items are FREE OF LIENS and ENCUMBRANCES, and that good title and interest will pass to the purchaser at the time of sale.

Client hereby agrees to indemnify {{COMPANY_NAME}} and its employees and volunteers from any case arising out of ownership dispute before, during, or after the sale.

LIVE estate sale will be held on {{SALE_DATES}}. Online sales may pre/postdate the sale dates.

PAYMENT AGREEMENT

We require a deposit of {{DEPOSIT}} made payable to {{COMPANY_NAME}} to secure the date of your sale. This deposit will be applied to our portion of the net proceeds after the sale.

The Client will remove from public access and/or take all personal items from the premises prior to the sale that are not to be included in the sale. Larger items that cannot be moved will clearly be marked "sold" if they are not to be included in the sale.

Ten (10) days before the sale, all items that remain on the premises will be included in the sale unless marked "sold" or "removed from public view" as above. If the Client removes any items after this point that are not marked as "sold", {{COMPANY_NAME}} reserves the right to charge a 30% commission on {{COMPANY_NAME}} appraised value and reduce it from the client's portion of the net proceeds. This rule is to ensure that we can properly prepare and advertise for the sale without having items removed at the last minute.

{{COMPANY_NAME}} is responsible for paying the advertising costs prior to the sale. This includes advertising on all websites, paid social media, emails to our loyal client list, and directional signs in appropriate places for locating the sale. We rarely take out newspaper ads due to their ineffective results.

We supply everything needed to organize, display, price and sell the contents of the home in a professional and customer friendly atmosphere. Given our substantial experience, we reserve the right to make all pricing decisions after any items have been marked with a reserve price. Understand that more than 75% of the sale attendees are looking for a good deal. Retail prices should not be the expectation.

At your discretion, the household contents that are not sellable will be donated or discarded. If we find anything of a personal nature, we will put the items aside in a box for safekeeping. After the sale, all items that were not sold will either be donated to a non-profit organization or discarded. We will contact the client before discarding items. We do not offer delivery of items.

If necessary, a dumpster(s) and/or trash hauling fee will be deducted from net client proceeds.

At the end of the sale {{COMPANY_NAME}} will clear out all personal tables, equipment and supplies used for sale within 5-7 days. Although we will make every effort to respect the property, {{COMPANY_NAME}} is not responsible for soiled carpets, floors, baseboards, walls, window, counters, etc. that may occur in preparation of the sale, the sale itself, or removal of items post-sale.

We will handle all the cash and change needed for the sale. We do not accept checks on the day of the sale. For purchases over $100 we allow for credit card sales.

No client or relative of the estate is to be present while the sale is being conducted unless prior permission is granted. We understand this is a sensitive time for all family members involved and being present often makes the buying customer uncomfortable, which results in fewer overall sales.

We will research all valuable items to be sold and document prices in groups using price stickers/tags. Merchandise will be marketed so that it receives the best price. Most items under $10.00 will not be tag priced. Customers like to "bundle" these items, and they will be priced at the checkout table.

We reserve the right to sell something to a customer before the LIVE sale in certain circumstances (collectibles, rare items, etc.) to get the best price for it.

{{COMPANY_NAME}} requests a house key, lockbox number or access through the garage while preparing for the sale. Access will be needed no later than 3 days prior to the sale. Our preference is to have access 7 days prior to the sale for preparation and marketing purposes.

    [  ]  I agree to all the terms in the above PAYMENT AGREEMENT section.

PROCEEDS AGREEMENT

Seller keeps {{SELLER_SPLIT}}% and {{COMPANY_NAME}} {{COMMISSION_RATE}}% of total gross sales. Minimum fee: {{MINIMUM_FEE}}.

{{COMPANY_NAME}} may be contracted for overall clean out and trash removal after the sale is completed. Net proceeds, once contents removal is completed, will be dispersed to the client within 24 hours. Cash or check is the typical disbursement method.

Any disbursements among other stakeholders in this agreement are the responsibility of the client. {{COMPANY_NAME}} is not liable for disbursements to other stakeholders listed in the agreement. We provide a written inventory list of the items sold and the amounts sold for. The list is not detailed but general in nature.

After the live sale ends, the remaining items may be sold online at the discretion of {{COMPANY_NAME}}. At the completion of the sale, {{COMPANY_NAME}} will document the items that will go onto the ecommerce store for continued sales efforts. As sales are made online, the seller will be notified and a commission payout will be completed at the end of the current month. All proceeds will be added together for one lump sum payment.

    [  ]  I agree to all the terms in the above PROCEEDS AGREEMENT section.

CANCELLATION POLICY

If the client requests to cancel the sale within 14 days of the set date on this contract, the deposit will not be returned. If the client requests to cancel the sale more than 14 days prior to the sale date, we will return the deposit within 7 business days.

    [  ]  I agree to all the terms in the above CANCELLATION POLICY section.

HELD-HARMLESS AGREEMENT

I have read the above and do agree to abide by the same. I will not hold {{COMPANY_NAME}}, or its employees or volunteers, liable for accidents, injury or theft on the property. {{COMPANY_NAME}} has its own insurance. The home must have a current insurance policy that covers theft, fire and accident coverage. By signing this contract, the client agrees to indemnify {{COMPANY_NAME}} for any property damage or losses.

All liability is released for any illness or harm from visitors in your home. All related liability is also released from {{COMPANY_NAME}}, staff or participants in the sale.

If any provision of this Agreement should later be deemed to be invalid or unenforceable, the balance of this Agreement shall remain in full force and effect.

    [  ]  I agree to all the terms in the above HELD-HARMLESS section.

I have read the above and do agree to abide by the same.

ACCEPTED AND AGREED TO this {{CONTRACT_DATE}}

PRINTED CLIENT NAME: {{CLIENT_NAME}} (owner)

SIGNATURE OF CLIENT: __________________________________________

PRINTED REPRESENTATIVE NAME: {{REPRESENTATIVE}} - {{COMPANY_NAME}}

SIGNATURE OF REPRESENTATIVE: __________________________________

CLIENT INFORMATION

Name(s): {{CLIENT_NAME}}

Email: _________________________________________  Phone(s): _______________________________

Future Mailing Address: ___________________________________________________________

ADDITIONAL INFORMATION & PROVISIONS

Cleanout services will be provided at an additional cost to the client. There is no obligation to have this additional service. Any dumpster charge will be covered by the proceeds of the sale. The additional cost for labor to fill the dumpster will also come from the proceeds of the sale. Should there need to be additional items disposed of over and beyond the allotted service, client will approve before moving forward.

Reserve pricing may be used for some items. It's important to note that {{COMPANY_NAME}} prices items based on years of sales experience. Reserve pricing should be used only on items that the owner wants to take with them if it doesn't sell.

If the additional clean out service is used, the home will be emptied, and broom swept. However, {{COMPANY_NAME}} does not use anything but a broom to clean the home. Any areas that require further cleaning fall outside the scope of service.

All online sales will be at the discretion of the owner and {{COMPANY_NAME}}. Items will be gathered in one area, photographed and documented before starting that phase.

All papers and personal items will be stored in a bedroom or other room off limits to the public. In the case of shredding, the owner will be responsible for the paperwork and shredding service. {{COMPANY_NAME}} will only be responsible for putting additional paperwork found in the designated room.`;

// Merge values into any contract wording. Unknown values become a visible blank
// line so the operator sees exactly what still needs typing.
export function fillContractText(text, values) {
  return Object.entries(values).reduce(
    (out, [token, value]) => out.split(token).join(String(value || '').trim() || BLANK),
    text,
  );
}

// Fill the standard contract from the sale's own records.
export function baseContractText({ sale, deal, preparedBy, deposit, commissionRate }) {
  return fillContractText(
    BASE_CONTRACT_TEMPLATE,
    contractValues({ sale, deal, preparedBy, deposit, commissionRate }),
  );
}