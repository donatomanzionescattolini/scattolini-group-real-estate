import {FormEvent, useEffect, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {useAdminContent} from '../admin/AdminContext';

interface LocationState {
    from?: string;
}

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const {login, loginError, isAuthenticated} = useAdminContent();
    const navigate = useNavigate();
    const location = useLocation();
    const from = ((location.state as LocationState | null)?.from ?? '/editor');

    useEffect(() => {
        if (isAuthenticated) {
            navigate(from, {replace: true});
        }
    }, [from, isAuthenticated, navigate]);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (await login(email, password)) {
            navigate(from, {replace: true});
        }
    };

    return (
        <section className="bg-section-bg py-24">
            <div className="site-container">
                <div className="mx-auto max-w-lg border border-navy/[0.1] bg-white p-8 shadow-card">
                    <p className="editorial-label">Admin Access</p>
                    <h1 className="mt-4 text-4xl">Sign in</h1>
                    <p className="mt-3 text-sm text-muted">
                        Use the admin credentials configured in environment variables.
                    </p>

                    <form className="mt-8 space-y-4" onSubmit={onSubmit}>
                        <div>
                            <label htmlFor="admin-email"
                                   className="mb-2 block text-xs font-semibold uppercase tracking-editorial text-muted">
                                Email
                            </label>
                            <input
                                id="admin-email"
                                type="email"
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                className="input-field"
                            />
                        </div>

                        <div>
                            <label htmlFor="admin-password"
                                   className="mb-2 block text-xs font-semibold uppercase tracking-editorial text-muted">
                                Password
                            </label>
                            <input
                                id="admin-password"
                                type="password"
                                required
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                className="input-field"
                            />
                        </div>

                        {loginError ? (
                            <p className="rounded border border-[#efc2c2] bg-[#fff3f3] p-3 text-sm text-[#8d2a2a]">
                                {loginError}
                            </p>
                        ) : null}

                        <button type="submit" className="button-primary w-full">
                            Sign in
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}
