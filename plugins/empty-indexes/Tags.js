import React from 'react';
import Layout from '@theme/Layout';
import DocTagsListPage from '@theme/DocTagsListPage';

export default function Tags() {
  return (
    <Layout title="Tags">
      <DocTagsListPage tags={[]} />
    </Layout>
  );
}
