import * as React from 'react';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { HttpManager } from './utils/APIClient';

interface EmployeeParams {
  id: string;
  name: string;
  mail: string;
  code: string;
  duty: string;
}

export default function StaffInfoDialog() {
  const [open, setOpen] = React.useState(false);
  const [employeeId, setEmployeeId] = React.useState('');
  const [name, setName] = React.useState('');
  const [mail, setMail] = React.useState('');
  const [code, setCode] = React.useState('');
  const [duty, setDuty] = React.useState('');

  const handleClickOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const handleRegister = async () => {
    const params: EmployeeParams = {
      id: employeeId,
      name,
      mail,
      code,
      duty,
    };

    try {
      const response = await HttpManager.addEmployee(params as any);
      console.log('Employee added successfully:', response);
    } catch (error) {
      console.error('Error adding employee:', error);
    }

    handleClose();
  };

  return (
    <React.Fragment>
      <Button name="regist" id="regist" variant="contained" sx={{ mt: 3, mb: 2 }} fullWidth onClick={handleClickOpen}>
        登録
      </Button>
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>社員情報</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            required
            margin="dense"
            id="id"
            name="id"
            label="ID"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            type="number"
            fullWidth
            variant="standard"
          />
          <TextField
            autoFocus
            required
            margin="dense"
            id="name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            label="名前"
            fullWidth
            variant="standard"
          />
          <TextField
            autoFocus
            required
            margin="dense"
            id="mail"
            name="mail"
            value={mail}
            onChange={(e) => setMail(e.target.value)}
            label="メール"
            type="email"
            fullWidth
            variant="standard"
          />
          <TextField
            autoFocus
            required
            margin="dense"
            id="code"
            name="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            label="社員コード"
            fullWidth
            variant="standard"
          />
          <TextField
            autoFocus
            required
            margin="dense"
            id="duty"
            name="duty"
            value={duty}
            onChange={(e) => setDuty(e.target.value)}
            label="役職"
            fullWidth
            variant="standard"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleRegister}>Register</Button>
        </DialogActions>
      </Dialog>
    </React.Fragment>
  );
}
