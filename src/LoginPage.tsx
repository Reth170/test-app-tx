import React, { useState } from 'react';
import { HttpManager } from './api';
import { useNavigate } from 'react-router-dom';

interface ResponseBody {
  code: number;
  success: boolean;
  message: string;
  type: string;
  data?: any;
}

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const params = {
      username,
      password
    };

    try {
      const response = await HttpManager.login(params) as ResponseBody;
      console.log(response.code);

      if (response.code === 200) {
        console.log('登录成功:', response.data);
        navigate('/contact');
      } else {
        setError('登录失败，请检查用户名和密码。');
      }
    } catch (err) {
      console.error('登录失败:', err);
      setError('登录失败，请稍后重试。');
    }
  };

  return (
    <div>
      <h2>Login</h2>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div>
          <label>Username:</label>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <label>Password:</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit">Login</button>
      </form>
    </div>
  );
}
