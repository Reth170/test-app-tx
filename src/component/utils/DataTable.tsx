import React, { useState, useEffect } from 'react';
import { DataGrid, GridColDef, GridRowId } from '@mui/x-data-grid';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material';

export interface ColumnConfig {
  field: string;
  headerName: string;
  type?: 'number' | 'text' | 'string';
  width?: number;
}

export interface FormFieldConfig {
  id: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'password';
  required?: boolean;
}

export interface DataTableProps<T> {
  columns: GridColDef[];
  getRowId: (row: T) => number;
  fetchData: () => Promise<T[]>;
  searchFn?: (query: string) => Promise<T[]>;
  deleteFn?: (id: number) => Promise<void>;
  addFn?: (params: Partial<T>) => Promise<void>;
  generatePdfFn?: () => Promise<ArrayBuffer>;
  addFormFields: FormFieldConfig[];
  searchPlaceholder?: string;
  showAddButton?: boolean;
  showPdfButton?: boolean;
  pdfButtonText?: string;
  addButtonLabel?: string;
  dialogTitle?: string;
  filterFn?: (rows: T[], query: string) => T[];
  renderExtraButtons?: () => React.ReactNode;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  getRowId,
  fetchData,
  searchFn,
  deleteFn,
  addFn,
  generatePdfFn,
  addFormFields,
  searchPlaceholder = 'Search',
  showAddButton = true,
  showPdfButton = false,
  pdfButtonText = 'Generate PDF',
  addButtonLabel = 'Add',
  dialogTitle = 'Add New Item',
  filterFn,
  renderExtraButtons,
}: DataTableProps<T>) {
  const [rows, setRows] = useState<T[]>([]);
  const [selectedRowIds, setSelectedRowIds] = useState<GridRowId[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [newItem, setNewItem] = useState<Partial<T>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const handleSelectionChange = (newSelection: GridRowId[]) => {
    setSelectedRowIds(newSelection);
  };

  const loadData = React.useCallback(async () => {
    try {
      const result = await fetchData();
      setRows(result);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }, [fetchData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearchChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = event.target.value;
    setSearchQuery(searchValue);

    if (searchFn) {
      try {
        const result = await searchFn(searchValue);
        setRows(result);
      } catch (error) {
        console.error('Error searching:', error);
      }
    }
  };

  const handleDelete = async () => {
    if (selectedRowIds.length === 0 || !deleteFn) {
      console.log('No rows selected for deletion');
      return;
    }

    try {
      for (const id of selectedRowIds) {
        await deleteFn(id as number);
      }
      await loadData();
      setSelectedRowIds([]);
    } catch (error) {
      console.error('Error deleting items:', error);
    }
  };

  const handleAdd = async () => {
    if (!addFn) return;

    try {
      await addFn(newItem);
      await loadData();
    } catch (error) {
      console.error('Error adding item:', error);
    }

    setOpenDialog(false);
    setNewItem({});
  };

  const handleGeneratePdf = async () => {
    if (!generatePdfFn) return;

    try {
      const pdfContent = await generatePdfFn();
      const blob = new Blob([pdfContent], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'export.pdf';
      a.click();
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  };

  const filteredRows = filterFn
    ? filterFn(rows, searchQuery)
    : rows;

  return (
    <div>
      <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {showAddButton && (
          <Button variant="contained" color="primary" onClick={() => setOpenDialog(true)}>
            {addButtonLabel}
          </Button>
        )}
        <TextField
          variant="outlined"
          label={searchPlaceholder}
          value={searchQuery}
          onChange={handleSearchChange}
          size="small"
        />
        {showPdfButton && generatePdfFn && (
          <Button variant="contained" color="secondary" onClick={handleGeneratePdf}>
            {pdfButtonText}
          </Button>
        )}
        {renderExtraButtons && renderExtraButtons()}
      </div>

      <div style={{ height: 400, width: '100%' }}>
        <DataGrid
          rows={filteredRows.map(row => ({ ...row, id: getRowId(row) }))}
          columns={columns}
          pageSizeOptions={[5, 10]}
          checkboxSelection
          rowSelectionModel={selectedRowIds}
          onRowSelectionModelChange={handleSelectionChange}
        />
      </div>

      {deleteFn && selectedRowIds.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <Button variant="contained" color="secondary" onClick={handleDelete}>
            Delete Selected
          </Button>
        </div>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle>{dialogTitle}</DialogTitle>
        <DialogContent>
          {addFormFields.map(field => (
            <TextField
              key={field.id}
              autoFocus={field.id === addFormFields[0].id}
              required={field.required}
              margin="dense"
              id={field.id}
              label={field.label}
              type={field.type || 'text'}
              fullWidth
              value={(newItem as any)[field.id] || ''}
              onChange={(e) => setNewItem({
                ...newItem,
                [field.id]: field.type === 'number' ? Number(e.target.value) : e.target.value
              })}
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)} color="primary">Cancel</Button>
          <Button onClick={handleAdd} color="primary">Add</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
