import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Download,
  Check,
  AlertTriangle,
  Edit2,
  Save
} from 'lucide-react';
import { documentService } from '../services/api';

export default function DocumentAnalysis() {
  const { id } = useParams();

  const [editing, setEditing] = useState(false);
  const [data, setData] = useState(null);
  const [issues, setIssues] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // URL used to display authenticated document file
  const [fileUrl, setFileUrl] = useState(null);

  const [editValues, setEditValues] = useState({});
  const [activeTab, setActiveTab] = useState('all');
  const [debugMode, setDebugMode] = useState(false);

  // ============================================================
  // LOAD DOCUMENT ANALYSIS
  // ============================================================
  useEffect(() => {
    const fetchDoc = async () => {
      try {
        setLoading(true);

        const result = await documentService.getDocumentAnalysis(id);

        setData(result);
        setIssues(result.issues || []);
        setTransactions(result.transactions || []);

        const initialEdits = {};

        if (result.extracted_fields) {
          result.extracted_fields.forEach((field) => {
            initialEdits[field.field_name] = field.field_value || '';
          });
        }

        setEditValues(initialEdits);
        setError(null);
      } catch (err) {
        console.error('Document analysis error:', err);
        setError('Failed to load document analysis');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchDoc();
    }
  }, [id]);

  // ============================================================
  // LOAD DOCUMENT FILE WITH AUTHENTICATION
  // ============================================================
  useEffect(() => {
    let objectUrl = null;

    const loadDocumentFile = async () => {
      try {
        const token = localStorage.getItem('token');

        if (!token || !id) {
          console.error('No authentication token or document ID');
          return;
        }

        const response = await fetch(
          `http://localhost:8000/api/documents/${id}/file`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!response.ok) {
          const errorText = await response.text();

          console.error(
            'Document file API error:',
            response.status,
            errorText
          );

          throw new Error(
            `Failed to load document file (${response.status})`
          );
        }

        const blob = await response.blob();

        objectUrl = URL.createObjectURL(blob);

        setFileUrl(objectUrl);

        console.log('Document file loaded successfully');
      } catch (err) {
        console.error('Document file loading error:', err);
      }
    };

    loadDocumentFile();

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [id]);

  // ============================================================
  // LOADING STATE
  // ============================================================
  if (loading) {
    return (
      <div className="p-8 text-center text-secondary">
        Loading analysis...
      </div>
    );
  }

  // ============================================================
  // ERROR STATE
  // ============================================================
  if (error) {
    return (
      <div
        className="p-8 text-center"
        style={{ color: 'var(--color-critical)' }}
      >
        {error}
      </div>
    );
  }

  // ============================================================
  // DOCUMENT NOT FOUND
  // ============================================================
  if (!data || !data.document) {
    return (
      <div className="p-8 text-center text-secondary">
        Document not found
      </div>
    );
  }

  const doc = data.document;
  const fields = data.extracted_fields || [];

  // ============================================================
  // DOWNLOAD DOCUMENT
  // ============================================================
  const handleDownload = () => {
    if (!fileUrl) {
      console.error('Document file is not loaded yet');
      return;
    }

    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = doc.original_filename || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ============================================================
  // FULLSCREEN DOCUMENT
  // ============================================================
  const handleFullscreen = () => {
    const viewer = document.getElementById('document-viewer');

    if (viewer && viewer.requestFullscreen) {
      viewer.requestFullscreen();
    }
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div
      className="flex-col h-full"
      style={{ overflow: 'hidden' }}
    >
      {/* ========================================================
          PAGE HEADER
      ======================================================== */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="font-medium text-sm text-secondary mb-1">
            Documents / {doc.original_filename}
          </div>

          <h1
            className="page-title"
            style={{ fontSize: '20px' }}
          >
            Document Analysis
          </h1>
        </div>

        <div className="flex gap-4 items-center">
          <div className="text-sm text-secondary text-right">
            <div>
              Uploaded:{' '}
              {doc.uploaded_at
                ? new Date(doc.uploaded_at).toLocaleString()
                : '-'}
            </div>

            <div
              className="flex items-center justify-end gap-1 mt-1 font-medium"
              style={{
                color:
                  doc.validation_status === 'VALID'
                    ? 'var(--color-success)'
                    : doc.validation_status === 'NEEDS_REVIEW'
                    ? 'var(--color-warning)'
                    : doc.validation_status === 'ISSUES_FOUND'
                    ? 'var(--color-critical)'
                    : 'var(--text-secondary)'
              }}
            >
              {doc.validation_status === 'NEEDS_REVIEW' && (
                <AlertTriangle size={14} />
              )}

              {doc.validation_status === 'VALID'
                ? 'Validated'
                : doc.validation_status === 'NEEDS_REVIEW'
                ? 'Needs Review'
                : doc.validation_status === 'ISSUES_FOUND'
                ? 'Issues Found'
                : 'Not Processed'}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          MAIN CONTENT
      ======================================================== */}
      <div
        className="flex gap-6 h-full"
        style={{
          overflow: 'hidden',
          paddingBottom: '32px'
        }}
      >
        {/* ======================================================
            LEFT SIDE - DOCUMENT VIEWER
        ====================================================== */}
        <div
          id="document-viewer"
          className="card flex-col flex-1"
          style={{
            padding: 0,
            overflow: 'hidden',
            display: 'flex'
          }}
        >
          {/* DOCUMENT TOOLBAR */}
          <div
            className="flex items-center justify-between"
            style={{
              padding: '12px 16px',
              borderBottom:
                '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg)'
            }}
          >
            <div className="font-medium text-sm text-secondary flex items-center gap-2">
              <span>{doc.original_filename}</span>

              {doc.raw_text && (
                <button
                  className="btn btn-secondary"
                  style={{
                    height: '24px',
                    padding: '0 8px',
                    fontSize: '10px',
                    marginLeft: '8px'
                  }}
                  onClick={() =>
                    setDebugMode(!debugMode)
                  }
                >
                  {debugMode
                    ? 'Show Document'
                    : 'Debug Raw OCR / JSON'}
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                className="btn-icon"
                title="Zoom Out"
                type="button"
              >
                <ZoomOut size={16} />
              </button>

              <button
                className="btn-icon"
                title="Zoom In"
                type="button"
              >
                <ZoomIn size={16} />
              </button>

              <button
                className="btn-icon"
                title="Fullscreen"
                type="button"
                onClick={handleFullscreen}
              >
                <Maximize size={16} />
              </button>

              <div
                style={{
                  width: '1px',
                  backgroundColor:
                    'var(--color-border)',
                  margin: '0 4px'
                }}
              />

              <button
                className="btn-icon"
                title="Download"
                type="button"
                onClick={handleDownload}
              >
                <Download size={16} />
              </button>
            </div>
          </div>

          {/* DOCUMENT CONTENT */}
          <div
            className="flex-1 flex"
            style={{
              backgroundColor: debugMode
                ? 'var(--color-bg)'
                : '#E2E8F0',
              overflow: 'hidden'
            }}
          >
            {/* ==================================================
                DEBUG MODE
            ================================================== */}
            {debugMode ? (
              <div
                className="flex-1 flex gap-4 p-4"
                style={{
                  height: '100%',
                  overflow: 'hidden',
                  minWidth: 0
                }}
              >
                {/* RAW OCR TEXT */}
                <div
                  className="flex-col flex-1"
                  style={{
                    height: '100%',
                    borderRight:
                      '1px solid var(--color-border)',
                    paddingRight: '16px',
                    minWidth: 0
                  }}
                >
                  <div className="text-xs font-semibold text-secondary uppercase tracking-wider mb-2">
                    Raw Extracted Text
                  </div>

                  <textarea
                    readOnly
                    className="input"
                    style={{
                      flex: 1,
                      width: '100%',
                      fontFamily: 'monospace',
                      fontSize: '12px',
                      backgroundColor:
                        'rgba(0,0,0,0.2)',
                      color: '#F1F5F9',
                      padding: '12px',
                      resize: 'none',
                      border:
                        '1px solid var(--color-border)',
                      borderRadius: '6px'
                    }}
                    value={
                      doc.raw_text ||
                      'No raw text extracted.'
                    }
                  />
                </div>

                {/* STRUCTURED JSON */}
                <div
                  className="flex-col flex-1"
                  style={{
                    height: '100%',
                    paddingLeft: '16px',
                    minWidth: 0
                  }}
                >
                  <div className="text-xs font-semibold text-secondary uppercase tracking-wider mb-2">
                    Structured JSON
                  </div>

                  <pre
                    style={{
                      flex: 1,
                      margin: 0,
                      fontFamily: 'monospace',
                      fontSize: '11px',
                      color: '#38BDF8',
                      backgroundColor:
                        'rgba(0,0,0,0.2)',
                      padding: '12px',
                      borderRadius: '6px',
                      overflowY: 'auto',
                      border:
                        '1px solid var(--color-border)'
                    }}
                  >
                    <code>
                      {data.structured_json || '{}'}
                    </code>
                  </pre>
                </div>
              </div>
            ) : (
              /* =================================================
                 REAL DOCUMENT VIEWER
              ================================================== */
              <div
                className="flex-1 flex items-center justify-center"
                style={{
                  width: '100%',
                  height: '100%'
                }}
              >
                {fileUrl ? (
                  doc.mime_type &&
                  doc.mime_type.startsWith('image/') ? (
                    <img
                      src={fileUrl}
                      alt="Document"
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain'
                      }}
                    />
                  ) : (
                    <iframe
                      src={fileUrl}
                      title="Document Viewer"
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 'none'
                      }}
                    />
                  )
                ) : (
                  <div className="text-secondary">
                    Loading document...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ======================================================
            RIGHT SIDE
        ====================================================== */}
        <div
          className="flex-col gap-6"
          style={{
            width: '400px',
            height: '100%',
            overflowY: 'auto',
            paddingRight: '8px',
            paddingBottom: '32px'
          }}
        >
          {/* ====================================================
              EXTRACTED INFORMATION
          ==================================================== */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2
                className="section-title"
                style={{ marginBottom: 0 }}
              >
                Extracted Information
              </h2>

              {doc.processing_status ===
                'PROCESSING' && (
                <span className="text-sm text-secondary">
                  Processing...
                </span>
              )}

              {doc.processing_status ===
                'FAILED' && (
                <span
                  className="text-sm"
                  style={{
                    color:
                      'var(--color-critical)'
                  }}
                >
                  Extraction Failed
                </span>
              )}

              {editing ? (
                <button
                  className="btn btn-primary"
                  style={{
                    height: '28px',
                    padding: '0 12px',
                    fontSize: '12px'
                  }}
                  onClick={() =>
                    setEditing(false)
                  }
                >
                  <Save size={14} />
                  Save Changes
                </button>
              ) : (
                fields.length > 0 && (
                  <button
                    className="btn btn-secondary"
                    style={{
                      height: '28px',
                      padding: '0 12px',
                      fontSize: '12px'
                    }}
                    onClick={() =>
                      setEditing(true)
                    }
                  >
                    <Edit2 size={14} />
                    Edit
                  </button>
                )
              )}
            </div>

            <div className="flex-col gap-6">
              {doc.processing_status ===
                'COMPLETED' &&
              fields.length === 0 ? (
                <div className="text-sm text-secondary">
                  No structured fields could be
                  extracted from this document.
                </div>
              ) : fields.length > 0 ? (
                <div>
                  {/* TABS */}
                  <div
                    className="flex gap-1 mb-4 pb-2"
                    style={{
                      borderBottom:
                        '1px solid var(--color-border)',
                      overflowX: 'auto',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {[
                      'all',
                      'extracted',
                      'missing',
                      'inconsistent',
                      'suspicious',
                      'low_confidence'
                    ].map((tab) => {
                      const count =
                        tab === 'all'
                          ? fields.length
                          : fields.filter(
                              (f) =>
                                f.status ===
                                (tab ===
                                'extracted'
                                  ? 'valid'
                                  : tab)
                            ).length;

                      return (
                        <button
                          key={tab}
                          onClick={() =>
                            setActiveTab(tab)
                          }
                          type="button"
                          style={{
                            padding:
                              '4px 8px',
                            fontSize: '11px',
                            borderRadius: '4px',
                            border: 'none',
                            cursor: 'pointer',
                            fontWeight:
                              activeTab === tab
                                ? '600'
                                : '400',
                            color:
                              activeTab === tab
                                ? 'white'
                                : '#829AB1',
                            backgroundColor:
                              activeTab === tab
                                ? 'var(--color-secondary)'
                                : 'transparent'
                          }}
                        >
                          {tab
                            .replace(
                              '_',
                              ' '
                            )
                            .toUpperCase()}{' '}
                          ({count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">
                    Detected Fields
                  </div>

                  <div className="flex-col gap-3">
                    {fields
                      .filter(
                        (f) =>
                          activeTab === 'all' ||
                          f.status ===
                            (activeTab ===
                            'extracted'
                              ? 'valid'
                              : activeTab)
                      )
                      .map((field) => (
                        <FieldRow
                          key={field.id}
                          label={
                            field.field_name
                          }
                          value={
                            editValues[
                              field.field_name
                            ]
                          }
                          status={field.status}
                          editing={editing}
                          onChange={(value) =>
                            setEditValues({
                              ...editValues,
                              [field.field_name]:
                                value
                            })
                          }
                          confidenceLevel={
                            field.confidence_level
                          }
                          pageNumber={
                            field.page_number
                          }
                          evidenceText={
                            field.evidence_text
                          }
                        />
                      ))}
                  </div>
                </div>
              ) : null}

              {/* =================================================
                  TRANSACTIONS
              ================================================== */}
              {doc.processing_status ===
                'COMPLETED' &&
                doc.document_type ===
                  'BANK_STATEMENT' && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">
                      Extracted Transactions
                    </div>

                    {!transactions ||
                    transactions.length === 0 ? (
                      <div className="text-sm text-secondary">
                        No transactions could be
                        extracted.
                      </div>
                    ) : (
                      <div
                        style={{
                          overflowX: 'auto'
                        }}
                      >
                        <table
                          style={{
                            width: '100%',
                            fontSize: '13px',
                            borderCollapse:
                              'collapse'
                          }}
                        >
                          <thead>
                            <tr
                              style={{
                                borderBottom:
                                  '1px solid var(--color-border)',
                                textAlign: 'left'
                              }}
                            >
                              <th className="pb-2 text-secondary font-medium">
                                Date
                              </th>

                              <th className="pb-2 text-secondary font-medium">
                                Description
                              </th>

                              <th className="pb-2 text-secondary font-medium text-right">
                                Debit
                              </th>

                              <th className="pb-2 text-secondary font-medium text-right">
                                Credit
                              </th>
                            </tr>
                          </thead>

                          <tbody>
                            {transactions.map(
                              (transaction) => (
                                <tr
                                  key={
                                    transaction.id
                                  }
                                  style={{
                                    borderBottom:
                                      '1px solid var(--color-border)'
                                  }}
                                >
                                  <td className="py-2">
                                    {transaction.transaction_date ||
                                      '-'}
                                  </td>

                                  <td
                                    className="py-2"
                                    style={{
                                      maxWidth:
                                        '150px',
                                      whiteSpace:
                                        'nowrap',
                                      overflow:
                                        'hidden',
                                      textOverflow:
                                        'ellipsis'
                                    }}
                                  >
                                    {transaction.description ||
                                      '-'}
                                  </td>

                                  <td className="py-2 text-right">
                                    {transaction.debit
                                      ? Number(
                                          transaction.debit
                                        ).toFixed(
                                          2
                                        )
                                      : '-'}
                                  </td>

                                  <td className="py-2 text-right">
                                    {transaction.credit
                                      ? Number(
                                          transaction.credit
                                        ).toFixed(
                                          2
                                        )
                                      : '-'}
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
            </div>
          </div>

          {/* ====================================================
              VALIDATION RESULTS
          ==================================================== */}
          <div className="card">
            <h2 className="section-title mb-2">
              Validation Results
            </h2>

            <div
              className="flex gap-4 text-sm mb-6"
              style={{
                paddingBottom: '16px',
                borderBottom:
                  '1px solid var(--color-border)'
              }}
            >
              {(() => {
                const missingCount =
                  issues.filter(
                    (issue) =>
                      issue.issue_type ===
                      'MISSING'
                  ).length;

                const inconsistentCount =
                  issues.filter(
                    (issue) =>
                      issue.issue_type ===
                      'INCONSISTENT'
                  ).length;

                const suspiciousCount =
                  issues.filter(
                    (issue) =>
                      issue.issue_type ===
                      'SUSPICIOUS'
                  ).length;

                const validCount =
                  fields.filter(
                    (field) =>
                      field.status === 'valid'
                  ).length;

                const checkedCount =
                  validCount +
                  missingCount +
                  inconsistentCount +
                  suspiciousCount;

                return (
                  <>
                    <div>
                      <span className="font-semibold">
                        {checkedCount}
                      </span>{' '}
                      checked
                    </div>

                    <div
                      style={{
                        color:
                          'var(--color-success)'
                      }}
                    >
                      <span className="font-semibold">
                        {validCount}
                      </span>{' '}
                      valid
                    </div>

                    <div
                      style={{
                        color:
                          'var(--color-warning)'
                      }}
                    >
                      <span className="font-semibold">
                        {missingCount}
                      </span>{' '}
                      missing
                    </div>

                    <div
                      style={{
                        color:
                          'var(--color-critical)'
                      }}
                    >
                      <span className="font-semibold">
                        {inconsistentCount}
                      </span>{' '}
                      inconsistent
                    </div>

                    <div
                      style={{
                        color:
                          'var(--color-critical)'
                      }}
                    >
                      <span className="font-semibold">
                        {suspiciousCount}
                      </span>{' '}
                      suspicious
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="flex-col gap-4">
              {issues.length === 0 ? (
                <div className="text-sm text-secondary">
                  No validation issues detected.
                </div>
              ) : (
                issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="flex-col gap-2 p-3"
                    style={{
                      backgroundColor:
                        issue.severity === 'HIGH'
                          ? 'var(--color-critical-bg)'
                          : 'var(--color-warning-bg)',
                      borderRadius: '6px',
                      border:
                        issue.severity === 'HIGH'
                          ? '1px solid #FCA5A5'
                          : '1px solid #FCD34D'
                    }}
                  >
                    <div
                      className="flex items-center justify-between text-xs font-bold"
                      style={{
                        color:
                          issue.severity ===
                          'HIGH'
                            ? 'var(--color-critical)'
                            : 'var(--color-warning)'
                      }}
                    >
                      <span>
                        {issue.issue_type}{' '}
                        INFORMATION
                      </span>

                      <span>
                        {issue.severity} Severity
                      </span>
                    </div>

                    <div className="text-sm font-medium mb-1">
                      {issue.description ||
                        `${issue.field_name} has a validation issue.`}
                    </div>

                    {issue.detected_value && (
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-secondary">
                          Detected:
                        </span>

                        <span className="font-medium">
                          {issue.detected_value}
                        </span>
                      </div>
                    )}

                    {issue.expected_value && (
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-secondary">
                          Expected:
                        </span>

                        <span className="font-medium">
                          {issue.expected_value}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ================================================================
// FIELD ROW COMPONENT
// ================================================================
function FieldRow({
  label,
  value,
  status,
  editing,
  onChange,
  confidenceLevel,
  pageNumber,
  evidenceText
}) {
  return (
    <div
      className="flex-col gap-1"
      style={{
        padding: '8px 12px',
        border:
          '1px solid var(--color-border)',
        borderRadius: '6px',
        backgroundColor:
          'rgba(255, 255, 255, 0.02)'
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div
          className="text-sm font-semibold text-secondary"
          style={{
            width: '130px',
            flexShrink: 0
          }}
        >
          {label}
        </div>

        {editing ? (
          <input
            type="text"
            className="input"
            style={{
              flex: 1,
              height: '28px',
              padding: '4px 8px',
              fontSize: '13px'
            }}
            value={
              value === 'Not detected'
                ? ''
                : value || ''
            }
            onChange={(e) =>
              onChange(e.target.value)
            }
          />
        ) : (
          <div className="text-sm font-medium flex-1 text-right">
            {value || '—'}
          </div>
        )}

        <div
          style={{
            width: '16px',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        >
          {status === 'valid' && (
            <Check
              size={16}
              color="var(--color-success)"
            />
          )}

          {status === 'missing' && (
            <AlertTriangle
              size={16}
              color="var(--color-warning)"
            />
          )}

          {status === 'inconsistent' && (
            <AlertTriangle
              size={16}
              color="var(--color-critical)"
            />
          )}

          {status === 'suspicious' && (
            <AlertTriangle
              size={16}
              color="var(--color-critical)"
            />
          )}

          {status === 'low_confidence' && (
            <AlertTriangle
              size={16}
              color="var(--color-warning)"
            />
          )}
        </div>
      </div>

      {!editing && (
        <div
          className="flex-col gap-1 mt-1"
          style={{
            fontSize: '11px',
            color: '#829AB1',
            borderTop:
              '1px dashed rgba(255,255,255,0.05)',
            paddingTop: '4px'
          }}
        >
          <div className="flex justify-between">
            <span>
              Confidence:{' '}
              <strong
                style={{
                  color:
                    confidenceLevel === 'HIGH'
                      ? 'var(--color-success)'
                      : confidenceLevel ===
                        'MEDIUM'
                      ? 'var(--color-warning)'
                      : 'var(--color-critical)'
                }}
              >
                {confidenceLevel || 'N/A'}
              </strong>
            </span>

            {pageNumber && (
              <span>
                Page: {pageNumber}
              </span>
            )}
          </div>

          {evidenceText &&
            evidenceText !==
              'Field not found in search patterns.' && (
              <div
                style={{
                  fontStyle: 'italic',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: '#64748B'
                }}
                title={evidenceText}
              >
                "{evidenceText}"
              </div>
            )}
        </div>
      )}
    </div>
  );
}