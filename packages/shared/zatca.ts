/**
 * ZATCA (Fatoorah Phase 2) E-Invoicing TLV & QR Utility
 * Compliant with Saudi Arabia Zakat, Tax and Customs Authority specifications.
 */

export interface ZatcaInvoicePayload {
  sellerName: string;
  vatNumber: string;
  timestamp: string;
  totalWithVat: number | string;
  vatAmount: number | string;
}

export const QAFNEST_ZATCA_DEFAULTS = {
  sellerNameAr: "مؤسسة قاف نست للخدمات الفندقية والسياحية",
  sellerNameEn: "Qafnest Establishment",
  branchNameEn: "Qafnest Hotel & Tourism Services Establishment",
  tinNumber: "3118649542",
  vatNumber: "311864954200003",
  crNumber: "7037051153",
  licenseNumber: "7037051153",
  certificateNumber: "100261182135704",
  addressEn: "4056, Jeddah 22262-7446, Kingdom of Saudi Arabia",
  addressAr: "4056، جدة 22262-7446، المملكة العربية السعودية",
  vatRate: 0.15,
};

/**
 * Encodes Tag-Length-Value (TLV) according to ZATCA Simplified Tax Invoice requirements:
 * Tag 1: Seller's Name
 * Tag 2: VAT Registration Number
 * Tag 3: Time Stamp (ISO 8601)
 * Tag 4: Invoice Total (with VAT)
 * Tag 5: VAT Total
 */
export function generateZatcaTlvBase64(payload: ZatcaInvoicePayload): string {
  try {
    const encodeLength = (len: number): Buffer => {
      if (len < 128) return Buffer.from([len]);
      const bytes: number[] = [];
      let tmp = len;
      while (tmp > 0) {
        bytes.unshift(tmp & 0xff);
        tmp >>= 8;
      }
      return Buffer.from([0x80 | bytes.length, ...bytes]);
    };

    const formatValue = (tag: number, val: string): Buffer => {
      const valBuf = Buffer.from(val, "utf8");
      const lenBuf = encodeLength(valBuf.length);
      const tagBuf = Buffer.from([tag]);
      return Buffer.concat([tagBuf, lenBuf, valBuf]);
    };

    const sellerBuf = formatValue(1, payload.sellerName);
    const vatNumBuf = formatValue(2, payload.vatNumber);
    const timeBuf = formatValue(3, payload.timestamp);
    const totalBuf = formatValue(4, Number(payload.totalWithVat).toFixed(2));
    const vatBuf = formatValue(5, Number(payload.vatAmount).toFixed(2));

    const tlvBuffer = Buffer.concat([sellerBuf, vatNumBuf, timeBuf, totalBuf, vatBuf]);
    return tlvBuffer.toString("base64");
  } catch {
    // Fallback if Buffer is not globally accessible in some browser environments
    return btoa(
      unescape(
        encodeURIComponent(
          `${payload.sellerName}|${payload.vatNumber}|${payload.timestamp}|${payload.totalWithVat}|${payload.vatAmount}`
        )
      )
    );
  }
}

