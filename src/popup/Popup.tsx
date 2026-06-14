import React, { useState, useEffect } from 'react';
import FileUpload, { FileData } from './components/FileUpload';
import ConversionStatus from './components/ConversionStatus';
import UIFieldsEditor from './components/UIFieldsEditor';
import { useConversion } from './hooks/useConversion';
import { extractUIDataFromPage } from './utils/uiExtractor';
import { UIExtractedData, emptyUIData } from './types/uiData';

const Popup: React.FC = () => {
  const [fileData, setFileData] = useState<FileData | null>(null);
  const [uiData, setUiData] = useState<UIExtractedData>(emptyUIData);
  const [isExtractingUI, setIsExtractingUI] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const { state, convert, retry, reset } = useConversion();

  // Extract UI data when popup opens
  useEffect(() => {
    const extractData = async () => {
      setIsExtractingUI(true);
      try {
        const extracted = await extractUIDataFromPage();
        setUiData(extracted);
      } catch (error) {
        console.error('Failed to extract UI data:', error);
        setUiData(emptyUIData);
      } finally {
        setIsExtractingUI(false);
      }
    };

    extractData();
  }, []);

  const handleFileSelect = (data: FileData | null) => {
    setFileData(data);
    // Reset conversion state and retry count when new file is selected
    if (data && state.status !== 'idle') {
      reset();
      setRetryCount(0);
    }
  };

  const handleConvert = async () => {
    if (!fileData || !fileData.validation.isValid || !fileData.file) {
      return;
    }

    setRetryCount(0);
    await convert(fileData.file, uiData, 0);
  };

  const handleRetry = async () => {
    if (!fileData || !fileData.validation.isValid || !fileData.file) {
      return;
    }

    await retry(fileData.file, uiData, retryCount);
    setRetryCount(prev => prev + 1);
  };

  return (
    <div className="w-full bg-gray-50">
      {/* Header */}
      <div className="bg-blue-600 text-white p-2">
        <h1 className="text-base font-bold">ZetOCR</h1>
        <p className="text-xs text-blue-100">PDF to Excel Converter</p>
      </div>

      {/* Main Content */}
      <div className="p-3">
        {/* UI Fields Editor - Show extracted/editable fields */}
        {isExtractingUI ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 mt-2">
            <p className="text-sm text-gray-500 text-center">
              Extracting data from page...
            </p>
          </div>
        ) : (
          <UIFieldsEditor data={uiData} onChange={setUiData} />
        )}

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 mt-2">
          <h2 className="text-base font-semibold text-gray-800 mb-2">
            Upload PDF Document
          </h2>
          
          {/* File Upload Component */}
          <FileUpload 
            onFileSelect={handleFileSelect} 
            disabled={state.status === 'converting'}
          />

          {/* Convert Button */}
          <button
            onClick={handleConvert}
            disabled={
              !fileData ||
              !fileData.validation.isValid ||
              state.status === 'converting'
            }
            className={`
              mt-2 w-full py-2 px-4 rounded-lg font-medium transition-colors
              ${
                fileData &&
                fileData.validation.isValid &&
                state.status !== 'converting'
                  ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }
            `}
          >
            {state.status === 'converting' ? 'Converting...' : 'Convert to Excel'}
          </button>
        </div>

        {/* Conversion Status */}
        <ConversionStatus
          status={state.status}
          progress={state.progress}
          error={state.error}
          canRetry={state.canRetry}
          onRetry={handleRetry}
        />

        {/* Status Section */}
        {state.status === 'idle' && fileData && fileData.validation.isValid && (
          <div className="mt-2 text-sm text-gray-500 text-center">
            Ready to convert
          </div>
        )}
      </div>
    </div>
  );
};

export default Popup;
