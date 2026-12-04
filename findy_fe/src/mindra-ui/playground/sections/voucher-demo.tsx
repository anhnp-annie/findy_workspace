import { DateInput, Field, FieldGroup, FieldLabel, Lookup, NumberInput } from '../../components';
import styles from './sections.module.css';

import type { ILookupOption } from '../../components';

const PARTNERS: ILookupOption[] = [
  { value: 'ncc001', code: 'NCC001', name: 'Công ty TNHH Văn phòng phẩm Minh An' },
  { value: 'ncc002', code: 'NCC002', name: 'Công ty CP Thiết bị Đông Á' },
  { value: 'kh001', code: 'KH001', name: 'Công ty TNHH Thương mại Hoà Bình' },
  { value: 'nv001', code: 'NV001', name: 'Nguyễn Văn Bình' },
];

const ACCOUNTS: ILookupOption[] = [
  { value: '1111', code: '1111', name: 'Tiền Việt Nam' },
  { value: '1121', code: '1121', name: 'Tiền gửi ngân hàng' },
  { value: '131', code: '131', name: 'Phải thu của khách hàng' },
  { value: '331', code: '331', name: 'Phải trả cho người bán' },
  { value: '6422', code: '6422', name: 'Chi phí quản lý doanh nghiệp' },
];

/** Sample voucher form (Figma "Phiếu chi"): horizontal fields with the entry inputs. */
export const VoucherDemo = () => (
  <FieldGroup className={styles.voucher}>
    <Field orientation="horizontal">
      <FieldLabel htmlFor="voucher-partner">Đối tượng</FieldLabel>
      <Lookup
        codeLabel="Mã"
        defaultValue="ncc001"
        emptyText="Không có kết quả"
        id="voucher-partner"
        nameLabel="Tên"
        options={PARTNERS}
      />
    </Field>
    <Field orientation="horizontal">
      <FieldLabel htmlFor="voucher-account">TK Nợ</FieldLabel>
      <Lookup
        codeLabel="Mã"
        emptyText="Không có kết quả"
        id="voucher-account"
        nameLabel="Tên"
        options={ACCOUNTS}
        placeholder="Chọn tài khoản"
      />
    </Field>
    <Field orientation="horizontal">
      <FieldLabel htmlFor="voucher-posting-date">Ngày hạch toán</FieldLabel>
      <DateInput
        defaultValue="2026-12-06"
        id="voucher-posting-date"
        pickerLabel="Chọn ngày hạch toán"
        placeholder="dd/mm/yyyy"
      />
    </Field>
    <Field orientation="horizontal">
      <FieldLabel htmlFor="voucher-amount">Số tiền</FieldLabel>
      <NumberInput defaultValue={850000} id="voucher-amount" />
    </Field>
  </FieldGroup>
);
