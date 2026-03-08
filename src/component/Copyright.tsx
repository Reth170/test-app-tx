import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';

interface CopyrightProps {
  href?: string;
  text?: string;
  [key: string]: any;
}

export default function Copyright(props: CopyrightProps) {
  const { href = 'https://intelli-sea.co.jp/', text = 'intelli-sea', ...other } = props;
  const theme = useTheme();

  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <Typography
      variant="body2"
      align="center"
      sx={{
        color: isDarkMode ? 'rgba(255, 255, 255, 0.7)' : 'text.secondary',
        '& a': {
          color: isDarkMode ? '#90caf9' : 'inherit',
          textDecoration: 'none',
          '&:hover': {
            color: isDarkMode ? '#64b5f6' : 'primary.main',
          },
        },
      }}
      {...other}
    >
      {'Copyright © '}
      <Link color="inherit" href={href}>
        {text}
      </Link>{' '}
      {new Date().getFullYear()}
      {'.'}
    </Typography>
  );
}
