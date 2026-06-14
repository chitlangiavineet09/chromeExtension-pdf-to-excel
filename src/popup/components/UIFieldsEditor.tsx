import React from 'react';
import { UIExtractedData } from '../types/uiData';

interface UIFieldsEditorProps {
  data: UIExtractedData;
  onChange: (data: UIExtractedData) => void;
}

/**
 * Component for displaying and editing UI-extracted fields
 * Shows 4 fields: customer_name, bank_name, bank_account_number, utr_number
 */
const UIFieldsEditor: React.FC<UIFieldsEditorProps> = ({ data, onChange }) => {
  const handleFieldChange = (field: keyof UIExtractedData, value: string) => {
    onChange({
      ...data,
      [field]: value.trim() || null,
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 mt-2">
      <h2 className="text-base font-semibold text-gray-800 mb-1">
        Transaction Details
      </h2>
      <p className="text-xs text-gray-500 mb-2">
        Extracted from the page. You can edit the values.
      </p>

      <div className="space-y-2">
        {/* Customer Name */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-0.5">
            Customer/Supplier
          </label>
          <input
            type="text"
            value={data.customer_name || ''}
            onChange={(e) => handleFieldChange('customer_name', e.target.value)}
            placeholder="Not found in UI"
            maxLength={200}
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Bank Name */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-0.5">
            Bank Name
          </label>
          <input
            type="text"
            value={data.bank_name || ''}
            onChange={(e) => handleFieldChange('bank_name', e.target.value)}
            placeholder="Not found in UI"
            maxLength={100}
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Bank Account Number */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-0.5">
            Bank Account Number
          </label>
          <input
            type="text"
            value={data.bank_account_number || ''}
            onChange={(e) => handleFieldChange('bank_account_number', e.target.value)}
            placeholder="Not found in UI"
            maxLength={50}
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* UTR Number */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-0.5">
            UTR Number
          </label>
          <input
            type="text"
            value={data.utr_number || ''}
            onChange={(e) => handleFieldChange('utr_number', e.target.value)}
            placeholder="Not found in UI"
            maxLength={100}
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>
    </div>
  );
};

export default UIFieldsEditor;
