import { describe, it, expect } from 'vitest';
import { findDetails, redactForModel, cleanOcrText, lookupValue } from './extract';

const kinds = (t: string) => findDetails(t).map((d) => [d.kind, d.value]);

describe('findDetails', () => {
  it('finds Malaysian mobile numbers in common formats', () => {
    expect(kinds('WhatsApp 012-345 6789 now')).toEqual([['phone', '012-345 6789']]);
    expect(kinds('call +60 11-2345 6789.')).toEqual([['phone', '+60 11-2345 6789']]);
    expect(kinds('wasap 0123456789')).toEqual([['phone', '0123456789']]);
  });
  it('finds landlines', () => {
    expect(kinds('Office: 03-2345 6789')).toEqual([['phone', '03-2345 6789']]);
  });
  it('does not treat pay amounts as numbers to check', () => {
    expect(findDetails('GAJI RM1000 -1400 SEBULAN, RM 100-300 sehari, 2-3 jam')).toEqual([]);
    expect(findDetails('Every 10 views RM20, RM3000-RM8000 monthly')).toEqual([]);
  });
  it('finds bank accounts next to a bank name, or long digit runs', () => {
    expect(kinds('Transfer to Maybank 1640 1234 5678 first')).toEqual([['account', '1640 1234 5678']]);
    expect(kinds('no akaun 8012345678')).toEqual([['account', '8012345678']]);
    expect(kinds('ref 12345678')).toEqual([]); // 8 digits, no bank word
  });
  it('keeps links whole, including wa.me links that contain a phone number', () => {
    expect(kinds('Register: wa.me/60123456789 or https://bit.ly/abc12.')).toEqual([
      ['link', 'wa.me/60123456789'],
      ['phone', '60123456789'],
      ['link', 'https://bit.ly/abc12'],
    ]);
  });
  it('separates e-mails from Telegram handles', () => {
    expect(kinds('email hr@fake-co.com or Telegram @HR_Siti2024')).toEqual([
      ['email', 'hr@fake-co.com'],
      ['handle', '@HR_Siti2024'],
    ]);
  });
});

describe('lookupValue', () => {
  it('gives Semak Mule plain local digits', () => {
    const [p] = findDetails('+60 12-345 6789');
    expect(lookupValue(p)).toBe('0123456789');
  });
});

describe('redactForModel', () => {
  it('uses the placeholders from the training and test data', () => {
    expect(redactForModel('WhatsApp 012-345 6789, email a@b.co, Maybank 1640 1234 5678')).toBe(
      'WhatsApp [phone], email [email], Maybank [account]',
    );
  });
  it('leaves links and plain text alone', () => {
    const t = 'Click wa.me/60123456789 to join, RM200 daily';
    expect(redactForModel(t)).toBe(t);
  });
});

describe('cleanOcrText', () => {
  it('drops timestamps, ticks and status-bar lines', () => {
    const raw = '10:41 4G 87%\nToday\nHi dear, part time job\nRM300 daily 10:42 pm ✓✓\n10:42\n';
    expect(cleanOcrText(raw).text).toBe('Hi dear, part time job RM300 daily');
  });
  it('rejoins words broken across lines', () => {
    expect(cleanOcrText('com-\nmission RM50').text).toBe('commission RM50');
  });
  it('sets the chat header number aside as the sender', () => {
    const r = cleanOcrText('+60 12-345 6789\nToday\nKerja online RM150 sehari');
    expect(r).toEqual({ text: 'Kerja online RM150 sehari', sender: ['+60 12-345 6789'] });
  });
});
