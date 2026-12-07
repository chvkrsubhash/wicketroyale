'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function FriendsPage() {
  const queryClient = useQueryClient();
  const pushToast = useAppStore((s) => s.pushToast);
  const [username, setUsername] = useState('');

  const { data } = useQuery({
    queryKey: ['friends'],
    queryFn: () =>
      apiFetch<{
        friends: { _id: string; username: string; countryCode: string; level: number }[];
        incomingRequests: { _id: string; fromUserId: { username: string; countryCode: string } }[];
      }>('/friends'),
  });

  async function sendRequest(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/friends/request', {
        method: 'POST',
        body: JSON.stringify({ username }),
      });
      pushToast('success', `Friend request sent to ${username}`);
      setUsername('');
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  async function acceptRequest(requestId: string) {
    await apiFetch('/friends/accept', {
      method: 'POST',
      body: JSON.stringify({ requestId }),
    });
    pushToast('success', 'Friend request accepted!');
    queryClient.invalidateQueries({ queryKey: ['friends'] });
  }

  return (
    <AppShell breadcrumb="Friends">
      <div>
        <h1 className="font-headline text-headline-lg">Friends &amp; Rivals</h1>
        <p className="text-body-md text-secondary-text">
          Connect with players and challenge them in Private Rooms.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        <form
          onSubmit={sendRequest}
          className="lg:col-span-5 p-gutter-xl rounded-md bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md"
        >
          <h2 className="font-headline text-headline-sm">Add Friend</h2>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter exact username..."
            className="w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
          />
          <button
            type="submit"
            className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold"
          >
            Send Friend Request
          </button>

          {data?.incomingRequests && data.incomingRequests.length > 0 && (
            <div className="pt-gutter-md border-t border-dark-outline-variant space-y-gutter-sm">
              <h3 className="font-headline text-headline-sm">Incoming Requests</h3>
              {data.incomingRequests.map((req) => (
                <div
                  key={req._id}
                  className="p-gutter-sm rounded bg-dark-surface-container flex items-center justify-between"
                >
                  <span>{req.fromUserId?.username}</span>
                  <button
                    type="button"
                    onClick={() => acceptRequest(req._id)}
                    className="px-gutter-md py-1 rounded bg-stadium-green text-primary-text text-label-sm"
                  >
                    Accept
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>

        <section className="lg:col-span-7 p-gutter-xl rounded-md bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md">
          <h2 className="font-headline text-headline-sm">
            Friends ({data?.friends?.length ?? 0})
          </h2>
          {!data?.friends || data.friends.length === 0 ? (
            <p className="text-body-sm text-secondary-text">No friends added yet.</p>
          ) : (
            <ul className="space-y-gutter-sm">
              {data.friends.map((f) => (
                <li
                  key={f._id}
                  className="p-gutter-md rounded bg-dark-surface-container flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium">{f.username}</p>
                    <p className="text-body-sm text-secondary-text">
                      {f.countryCode} • LVL {f.level}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}

